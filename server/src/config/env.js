require('dotenv').config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-crickethub-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 150),
  standardShippingFee: Number(process.env.STANDARD_SHIPPING_FEE ?? 12),
  lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD ?? 5),
};

if (!env.databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required');
}

if (env.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be explicitly set in production');
}

module.exports = env;
