import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Enforce strict multi-tenant context.
 * Ensures req.auth.cafeId exists and validates any assigned branch belongs to the same cafe.
 */
export const tenantContext = asyncHandler(async (req, _res, next) => {
  if (!req.auth || !req.auth.cafeId) {
    throw new AppError('Tenant context is missing.', 401);
  }

  if (req.auth.branchId) {
    const branch = await prisma.branch.findFirst({
      where: {
        id: req.auth.branchId,
        cafeId: req.auth.cafeId,
        isActive: true,
      },
      select: { id: true },
    });

    if (!branch) {
      throw new AppError('Assigned branch is invalid or inactive.', 403);
    }
  }

  return next();
});
