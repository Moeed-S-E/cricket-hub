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

app.use(helmet());

const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    credentials: true,
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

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
