import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

/**
 * CSRF defense-in-depth for cookie-authenticated endpoints (e.g. /auth/refresh, /auth/logout).
 * When a browser sends an Origin header, ensure it matches ALLOWED_ORIGINS.
 */
export function verifyAllowedOrigin(req, _res, next) {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  if (!env.allowedOriginsList.includes(origin)) {
    return next(new AppError('Origin not allowed.', 403));
  }

  return next();
}
