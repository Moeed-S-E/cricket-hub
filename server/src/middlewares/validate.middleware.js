const { ValidationError } = require('../utils/ApiError');

/**
 * Validates req.body, req.query, and/or req.params against Zod schemas.
 * Stores parsed results on req.validated to stay compatible with Express 5 getters.
 */
function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    const issues = [];
    req.validated = req.validated || {};

    const targets = [
      { key: 'params', schema: params, source: req.params },
      { key: 'query', schema: query, source: req.query },
      { key: 'body', schema: body, source: req.body },
    ];

    for (const { key, schema, source } of targets) {
      if (!schema) continue;
      const result = schema.safeParse(source || {});
      if (!result.success) {
        for (const issue of result.error.issues || []) {
          issues.push({
            location: key,
            field: issue.path.length > 0 ? issue.path.join('.') : key,
            message: issue.message,
          });
        }
      } else {
        req.validated[key] = result.data;
        if (key === 'body') {
          req.body = result.data;
        }
      }
    }

    if (issues.length > 0) {
      return next(new ValidationError('Please check your input and try again', issues));
    }

    return next();
  };
}

module.exports = { validate };
