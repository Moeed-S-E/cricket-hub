import axios from 'axios'

// Dev: Vite proxies /api to the local server. Production (Vercel): set VITE_API_BASE_URL
// to the Render URL, with or without the /api/v1 suffix.
function resolveBaseUrl() {
  const raw = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  if (!raw) return '/api/v1'
  return raw.endsWith('/api/v1') ? raw : `${raw}/api/v1`
}

const api = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
})

// Registered from main.jsx to avoid a circular import with the store.
let onUnauthorized = null
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

// Auth endpoints whose 401 responses must not trigger a forced logout
// (a failed logout call would otherwise re-trigger itself in a loop).
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/logout']

// ── GET cache ────────────────────────────────────────────────────────────────
// In-memory cache + in-flight de-duplication for public catalogue reads, so going
// Home -> Products reuses data instead of waiting on the network again.
// Any write request clears it.
const CACHE_TTL_MS = 60_000
const getCache = new Map() // key -> { expires, response }
const inFlight = new Map() // key -> Promise

export function clearApiCache() {
  getCache.clear()
}

const cacheKey = (url, config = {}) => `${url}?${JSON.stringify(config.params ?? {})}`

// Synchronous read of a cached response, even if expired (stale-while-revalidate:
// show the old data instantly, refresh in the background).
export function peekCache(url, config = {}) {
  return getCache.get(cacheKey(url, config))?.response ?? null
}

// Product summaries seen in any cached list, indexed by slug. Lets the detail page
// render instantly from the card the user just clicked.
const productIndex = new Map()
function indexProducts(response) {
  const list = response?.data?.products
  if (Array.isArray(list)) list.forEach((p) => p?.slug && productIndex.set(p.slug, p))
}
export function peekProduct(slug) {
  return productIndex.get(slug) ?? null
}

// Writes that cannot change public catalogue data must not wipe the cache
const NON_CATALOG_WRITES = ['/auth', '/cart', '/wishlist']

// Retry GETs that failed because of the network or a 5xx (e.g. API waking up, DB reconnecting)
const RETRY_DELAYS_MS = [700, 1800, 4000]
async function getWithRetry(url, config) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await api.get(url, config)
    } catch (err) {
      const status = err.response?.status
      const retryable = !err.response || status >= 500
      if (!retryable || attempt >= RETRY_DELAYS_MS.length) throw err
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]))
    }
  }
}

export function cachedGet(url, config = {}, ttl = CACHE_TTL_MS) {
  const key = cacheKey(url, config)
  const hit = getCache.get(key)
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.response)
  if (inFlight.has(key)) return inFlight.get(key)

  const request = getWithRetry(url, config)
    .then((response) => {
      getCache.set(key, { expires: Date.now() + ttl, response })
      indexProducts(response)
      return response
    })
    .finally(() => inFlight.delete(key))
  inFlight.set(key, request)
  return request
}

api.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toLowerCase()
  if (method !== 'get' && !NON_CATALOG_WRITES.some((p) => (config.url ?? '').startsWith(p))) {
    getCache.clear()
  }
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// The server wraps payloads as { success, message, data: {...}, meta }.
// Flatten data's keys to the top level (e.g. data.categories, data.order) and
// keep `data.data` for callers that read the nested form.
api.interceptors.response.use(
  (response) => {
    const body = response.data
    const inner = body?.data
    if (body && typeof body === 'object' && 'success' in body && inner && typeof inner === 'object' && !Array.isArray(inner)) {
      response.data = { ...inner, ...body, data: inner }
      if (body.meta && body.meta.pages === undefined && body.meta.totalPages !== undefined) {
        response.data.meta = { ...body.meta, pages: body.meta.totalPages }
      }
    }
    return response
  },
  (error) => {
    const url = error.config?.url ?? ''
    const isAuthCall = AUTH_PATHS.some((p) => url.includes(p))
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem('token')) {
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)

export default api
