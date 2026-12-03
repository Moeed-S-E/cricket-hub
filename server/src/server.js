const env = require('./config/env');
const prisma = require('./config/prisma');
const app = require('./app');

async function startServer() {
  await prisma.$connect();

  const server = app.listen(env.port, () => {
    console.log(`CricketHub API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`Swagger UI docs available at http://localhost:${env.port}/api-docs`);
  });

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
