import { AppError } from '../utils/appError.js';

/**
 * Validate req.body, req.query, and req.params against Zod schemas.
 * Stores parsed output on req.validated so controllers never read unvalidated input.
 *
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return function validateMiddleware(req, _res, next) {
    const errors = [];
    const validated = {};

    for (const key of ['params', 'query', 'body']) {
      if (!schemas[key]) continue;

      const result = schemas[key].safeParse(req[key]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length > 0 ? `${key}.${issue.path.join('.')}` : key,
            message: issue.message,
          });
        }
      } else {
        validated[key] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }

    req.validated = validated;
    return next();
  };
}
