const env = require('./config/env');
const prisma = require('./config/prisma');
const app = require('./app');

async function startServer() {
  await prisma.$connect();

  const server = app.listen(env.port, () => {
    console.log(`CricketHub API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`Swagger UI docs available at http://localhost:${env.port}/api-docs`);
  });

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

startServer().catch(async (err) => {
  console.error('Failed to start CricketHub server:', err);
  await prisma.$disconnect();
  process.exit(1);
});
