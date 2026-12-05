const { Prisma } = require('@prisma/client');
const env = require('../config/env');
const { ApiError, NotFoundError } = require('../utils/ApiError');

function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}

const DB_DOWN_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function mapPrismaError(err) {
  if (err instanceof Prisma.PrismaClientInitializationError || DB_DOWN_CODES.has(err?.code)) {
    return {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Service temporarily unavailable. Please try again in a moment.',
    };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : err.meta?.target || 'field';
      return {
        statusCode: 409,
        code: 'DUPLICATE_RESOURCE',
        message: `A record with that ${target} already exists`,
      };
    }
    if (err.code === 'P2025') {
      return {
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Requested record was not found',
      };
    }
    if (err.code === 'P2003') {
      return {
        statusCode: 409,
        code: 'FOREIGN_KEY_CONSTRAINT',
        message: 'Operation cannot be completed because this record is referenced by other data',
      };
    }
    if (err.code === 'P2014') {
      return {
        statusCode: 400,
        code: 'RELATION_VIOLATION',
        message: 'Invalid relation reference provided',
      };
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return {
      statusCode: 400,
      code: 'DATABASE_VALIDATION_ERROR',
      message: 'Invalid query parameters provided',
    };
  }

  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  }

  const prismaMapped = mapPrismaError(err);
  if (prismaMapped) {
    return res.status(prismaMapped.statusCode).json({
      success: false,
      error: {
        code: prismaMapped.code,
        message: prismaMapped.message,
      },
    });
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.nodeEnv === 'production' ? 'An unexpected server error occurred' : err.message || 'Internal server error',
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
