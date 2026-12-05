import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Extract Bearer token from Authorization header.
 * @param {import('express').Request} req
 * @returns {string|null}
 */
export function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
}

/**
 * Authenticate requests via Bearer Access JWT.
 * Verifies signature, user/cafe active flags, and tokenVersion for immediate revocation.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication required.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw new AppError('Invalid or expired access token.', 401);
  }

  if (!payload || typeof payload !== 'object' || !payload.sub || !payload.cafeId) {
    throw new AppError('Invalid access token payload.', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      cafeId: true,
      branchId: true,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: true,
      cafe: {
        select: {
          id: true,
          isActive: true,
        },
      },
    },
  });

  if (!user || !user.isActive || !user.cafe || !user.cafe.isActive) {
    throw new AppError('Account or cafe is inactive.', 401);
  }

  if (user.cafeId !== payload.cafeId || user.tokenVersion !== payload.tokenVersion) {
    throw new AppError('Session has been revoked. Please log in again.', 401);
  }

  req.auth = {
    userId: user.id,
    cafeId: user.cafeId,
    branchId: user.branchId,
    isOwner: user.isOwner,
    isPrimaryOwner: user.isPrimaryOwner,
    sid: payload.sid ?? null,
    tokenVersion: user.tokenVersion,
  };

  return next();
});
