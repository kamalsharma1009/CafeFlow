import { AppError } from '../utils/appError.js';

/**
 * Require cafe owner privileges (automatic full access).
 */
export function requireOwner(req, _res, next) {
  if (!req.auth?.isOwner) {
    return next(new AppError('Forbidden: Owner access is required.', 403));
  }
  return next();
}

/**
 * Require primary owner privileges.
 */
export function requirePrimaryOwner(req, _res, next) {
  if (!req.auth?.isPrimaryOwner) {
    return next(new AppError('Forbidden: Primary owner access is required.', 403));
  }
  return next();
}
