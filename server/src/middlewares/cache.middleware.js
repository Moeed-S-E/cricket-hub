// Response cache for public catalogue GETs (products, categories, brands).
//
// - Uses Upstash (UPSTASH_REDIS_REST_URL/TOKEN) or Redis (REDIS_URL) when set, otherwise an in-process Map.
// - Fresh entries live RESPONSE_CACHE_TTL_SECONDS (default 60).
// - A longer-lived "stale" copy (RESPONSE_CACHE_STALE_SECONDS, default 3600) is served
//   when the database fails with a 5xx, so the storefront keeps working through DB outages.
// - Any write request bumps a version counter, which invalidates every fresh entry at once.
const FRESH_TTL = Number(process.env.RESPONSE_CACHE_TTL_SECONDS ?? 60);
const STALE_TTL = Number(process.env.RESPONSE_CACHE_STALE_SECONDS ?? 3600);
const MAX_MEMORY_ENTRIES = 300;
const PREFIX = 'crickethub:cache:';

// ── Backends ────────────────────────────────────────────────────────────────
function createMemoryStore() {
  const map = new Map(); // key -> { expires, value }
  let version = 0;
  return {
    name: 'memory',
    async getVersion() { return version; },
    async bumpVersion() { version += 1; },
    async get(key) {
      const hit = map.get(key);
      if (!hit) return null;
      if (hit.expires <= Date.now()) { map.delete(key); return null; }
      return hit.value;
    },
    async set(key, value, ttlSeconds) {
      if (map.size >= MAX_MEMORY_ENTRIES) map.delete(map.keys().next().value);
      map.set(key, { expires: Date.now() + ttlSeconds * 1000, value });
    },
  };
}

function createRedisStore(url) {
  const Redis = require('ioredis');
  const client = new Redis(url, {
    lazyConnect: false,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false, // fail fast instead of queueing while Redis is down
    connectTimeout: 3000,
  });
  let warned = false;
  client.on('error', (err) => {
    if (!warned) console.warn(`[cache] Redis error: ${err.message} (requests will bypass the cache)`);
    warned = true;
  });
  client.on('ready', () => {
    warned = false;
    console.log('[cache] Redis connected');
  });
  return {
    name: 'redis',
    async getVersion() { return (await client.get(`${PREFIX}version`)) || '0'; },
    async bumpVersion() { await client.incr(`${PREFIX}version`); },
    async get(key) {
      const raw = await client.get(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    },
    async set(key, value, ttlSeconds) {
      await client.set(PREFIX + key, JSON.stringify(value), 'EX', ttlSeconds);
    },
  };
}

// Upstash REST client (HTTP, no TCP connection needed). Values are JSON-serialised automatically.
function createUpstashStore(url, token) {
  const { Redis } = require('@upstash/redis');
  const client = new Redis({ url, token, retry: false });
  return {
    name: 'upstash',
    async getVersion() { return (await client.get(`${PREFIX}version`)) ?? 0; },
    async bumpVersion() { await client.incr(`${PREFIX}version`); },
    async get(key) { return (await client.get(PREFIX + key)) ?? null; },
    async set(key, value, ttlSeconds) { await client.set(PREFIX + key, value, { ex: ttlSeconds }); },
  };
}

const store = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? createUpstashStore(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN)
  : process.env.REDIS_URL ? createRedisStore(process.env.REDIS_URL) : createMemoryStore();
console.log(`[cache] using ${store.name} store (fresh ${FRESH_TTL}s, stale ${STALE_TTL}s)`);

// Cache errors must never break a request
async function safe(fn, fallback = null) {
  try { return await fn(); } catch { return fallback; }
}

// Tiny in-process layer in front of the remote store (Upstash/Redis cost 1-2 network
// round trips per read). Cleared on any local write; other instances see changes within L1_TTL.
const L1_TTL_MS = Number(process.env.RESPONSE_CACHE_L1_TTL_SECONDS ?? 10) * 1000;
const l1 = new Map(); // url -> { expires, body }

function isCacheable(req) {
  if (FRESH_TTL <= 0 || req.method !== 'GET') return false;
  if (req.query.includeInactive) return false; // admin views
  if (req.originalUrl.includes('/reviews')) return false;
  return true;
}

async function responseCache(req, res, next) {
  if (!isCacheable(req)) return next();

  const l1Hit = store.name === 'memory' ? null : l1.get(req.originalUrl);
  if (l1Hit && l1Hit.expires > Date.now()) {
    res.setHeader('X-Cache', 'HIT-L1');
    return res.status(200).json(l1Hit.body);
  }

  const version = await safe(() => store.getVersion(), '0');
  const freshKey = `fresh:${version}:${req.originalUrl}`;
  const staleKey = `stale:${req.originalUrl}`;

  const hit = await safe(() => store.get(freshKey));
  if (hit) {
    if (store.name !== 'memory' && L1_TTL_MS > 0) l1.set(req.originalUrl, { expires: Date.now() + L1_TTL_MS, body: hit });
    res.setHeader('X-Cache', 'HIT');
    return res.status(200).json(hit);
  }

  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200) {
      if (store.name !== 'memory' && L1_TTL_MS > 0) l1.set(req.originalUrl, { expires: Date.now() + L1_TTL_MS, body });
      void safe(() => store.set(freshKey, body, FRESH_TTL));
      void safe(() => store.set(staleKey, body, STALE_TTL));
      res.setHeader('X-Cache', 'MISS');
      return json(body);
    }
    if (res.statusCode >= 500) {
      // Database/server failure: fall back to the last good response if we have one
      safe(() => store.get(staleKey)).then((stale) => {
        if (stale) {
          res.setHeader('X-Cache', 'STALE');
          res.status(200);
          json(stale);
        } else {
          json(body);
        }
      });
      return res;
    }
    return json(body);
  };
  return next();
}

// Any write anywhere in the API invalidates all fresh entries. The version is bumped
// before the handler runs, so a read issued right after the write response misses.
async function invalidateOnWrite(req, _res, next) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    l1.clear();
    await safe(() => store.bumpVersion());
  }
  next();
}

module.exports = { responseCache, invalidateOnWrite };
