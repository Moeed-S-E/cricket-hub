class ApiError extends Error {
  /**
   * Base HTTP error with machine-readable error code and optional field details.
   */
  constructor(statusCode, message, { code = 'INTERNAL_ERROR', details = null } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class BadRequestError extends ApiError {
  constructor(message = 'Bad request', details = null, code = 'BAD_REQUEST') {
    super(400, message, { code, details });
  }
}

class UnauthorizedError extends ApiError {
  constructor(message = 'Authentication required', code = 'UNAUTHORIZED') {
    super(401, message, { code });
  }
}

class ForbiddenError extends ApiError {
  constructor(message = 'You do not have permission to perform this action', code = 'FORBIDDEN') {
    super(403, message, { code });
  }
}

class NotFoundError extends ApiError {
  constructor(message = 'Resource not found', code = 'NOT_FOUND') {
    super(404, message, { code });
  }
}

class ConflictError extends ApiError {
  constructor(message = 'Resource conflict', code = 'CONFLICT') {
    super(409, message, { code });
  }
}

class ValidationError extends ApiError {
  constructor(message = 'Validation failed', details = null) {
    super(422, message, { code: 'VALIDATION_ERROR', details });
  }
}

module.exports = {
  ApiError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
};
