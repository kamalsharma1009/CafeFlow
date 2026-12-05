import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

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

/**
 * Enforce configurable RBAC permission for non-owner users.
 * Cafe owners (`isOwner === true`) automatically bypass permission checks.
 *
 * @param {string} resource
 * @param {'VIEW' | 'CREATE' | 'EDIT' | 'DELETE' | 'APPROVE'} action
 */
export function requirePermission(resource, action) {
  return asyncHandler(async (req, _res, next) => {
    if (!req.auth) {
      throw new AppError('Authentication required.', 401);
    }

    if (req.auth.isOwner) {
      return next();
    }

    const match = await prisma.userRole.findFirst({
      where: {
        userId: req.auth.userId,
        cafeId: req.auth.cafeId,
        role: {
          isActive: true,
          rolePermissions: {
            some: {
              permission: {
                resource,
                action,
              },
            },
          },
        },
      },
      select: { id: true },
    });

    if (!match) {
      throw new AppError(`Forbidden: Missing "${resource}:${action}" permission.`, 403);
    }

    return next();
  });
}
