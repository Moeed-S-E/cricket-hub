const { PrismaClient } = require('@prisma/client');
const env = require('./env');

const globalForPrisma = globalThis;

// Transient connection failures (typical with a remote pooler after idle time):
// P1001 can't reach DB, P1002 timeout, P1008 op timeout, P1017 server closed connection,
// P2024 pool timeout. Retry these a couple of times before failing the request.
const RETRYABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);
const MAX_RETRIES = 2;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createClient() {
  const base = new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

  return base.$extends({
    query: {
      async $allOperations({ args, query }) {
        for (let attempt = 0; ; attempt += 1) {
          try {
            return await query(args);
          } catch (err) {
            const retryable = RETRYABLE_CODES.has(err?.code) || err?.name === 'PrismaClientInitializationError';
            if (!retryable || attempt >= MAX_RETRIES) throw err;
            await sleep(400 * 2 ** attempt);
          }
        }
      },
    },
  });
}

const prisma = globalForPrisma.__cricketHubPrisma || createClient();

if (env.nodeEnv !== 'production') {
  globalForPrisma.__cricketHubPrisma = prisma;
}

module.exports = prisma;
