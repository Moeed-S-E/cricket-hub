const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const openApiSpec = require('./docs/openapi');
const { apiLimiter } = require('./middlewares/rateLimiter.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');
const v1Routes = require('./routes');

const app = express();

// Render (and most PaaS hosts) terminate TLS at a proxy: needed for correct client IPs
// (rate limiting) and secure cookies.
app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// CLIENT_URL: comma-separated origins. A leading "*." host wildcard is allowed,
// e.g. https://shop.vercel.app,https://*.vercel.app (Vercel preview deployments)
const originMatchers = allowedOrigins.map((entry) => {
  if (entry === '*') return () => true;
  if (entry.includes('*')) {
    const pattern = new RegExp(
      `^${entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+')}$`,
      'i'
    );
    return (origin) => pattern.test(origin);
  }
  const normalized = entry.replace(/\/$/, '');
  return (origin) => origin === normalized;
});

app.use(
  cors({
    origin(origin, callback) {
      // Non-browser clients (curl, health checks) send no Origin header
      if (!origin || originMatchers.some((match) => match(origin))) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Static product images (<repo>/products). Helmet's default CORP header is
// same-origin, which would block the client (different origin) from loading them.
app.use(
  '/products',
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.resolve(__dirname, '../../products'), { maxAge: '7d' })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'CricketHub server running' });
});

const swaggerUiOptions = {
  explorer: true,
  customSiteTitle: 'CricketHub API Docs',
  swaggerOptions: {
    persistAuthorization: true,
  },
};

const swaggerCspRelax = helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'script-src': ["'self'", "'unsafe-inline'"],
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': ["'self'", 'data:', 'https:'],
    },
  },
});

app.get('/api-docs.json', (_req, res) => res.json(openApiSpec));
app.get('/api/v1/docs.json', (_req, res) => res.json(openApiSpec));
app.use('/api-docs', swaggerCspRelax, swaggerUi.serve, swaggerUi.setup(openApiSpec, swaggerUiOptions));
app.get('/api/v1/docs', (_req, res) => res.redirect('/api-docs'));

app.use('/api', apiLimiter);
app.use('/api/v1', v1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
