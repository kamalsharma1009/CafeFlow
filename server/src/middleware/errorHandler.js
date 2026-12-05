import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { sendError } from '../utils/apiResponse.js';

/**
 * 404 handler for unmatched routes.
 */
export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

/**
 * Global Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  if (err.isOperational) {
    return sendError(res, err.message, err.statusCode, err.errors);
  }

  // Handle Prisma unique constraint violations cleanly
  if (err.code === 'P2002') {
    return sendError(res, 'A record with this unique value already exists.', 409);
  }

  // Handle Prisma foreign key / restricted delete violations
  if (err.code === 'P2003') {
    return sendError(res, 'Referenced record does not exist or cannot be removed.', 400);
  }

  // Handle invalid JSON payload
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 'Invalid JSON request body.', 400);
  }

  logger.error('Unhandled error', {
    name: err.name,
    message: err.message,
    ...(env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  });

  const message =
    env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error';

  return sendError(res, message, 500);
}
