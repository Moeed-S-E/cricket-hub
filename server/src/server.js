const env = require('./config/env');
const prisma = require('./config/prisma');
const app = require('./app');

// The DB can be unreachable at boot (network drop, Supabase waking up). Keep the API up
// and keep retrying in the background; requests fail with 503 until it connects.
async function connectWithRetry() {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await prisma.$connect();
      console.log('Database connected');
      return;
    } catch (err) {
      const delay = Math.min(30_000, 2_000 * attempt);
      console.error(`Database unreachable (${err.code ?? err.name}); retrying in ${delay / 1000}s`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function startServer() {
  const server = app.listen(env.port, () => {
    console.log(`CricketHub API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`Swagger UI docs available at http://localhost:${env.port}/api-docs`);
  });

  connectWithRetry();

  // Keep the pooled DB connection warm so the first request after idle time doesn't fail
  const keepAlive = setInterval(() => {
    prisma.$queryRaw`SELECT 1`.catch(() => {});
  }, 4 * 60 * 1000);
  keepAlive.unref();

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

// Last-resort guards: log instead of crashing the process on a stray async error
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));
process.on('uncaughtException', (err) => console.error('[uncaughtException]', err));

startServer().catch((err) => {
  // Only reachable if the HTTP server itself fails to start (e.g. port in use)
  console.error('Failed to start CricketHub server:', err);
  process.exit(1);
});
