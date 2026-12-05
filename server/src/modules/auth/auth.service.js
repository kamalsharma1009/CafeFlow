import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';
import { createCafeSlug, generateRandomToken, hashToken } from '../../utils/crypto.js';

export const REFRESH_COOKIE_NAME = 'cafeflow_refresh_token';

/**
 * Build cookie options for the HttpOnly refresh token cookie.
 */
export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE || env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/v1/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

/**
 * Build cookie clear options matching getRefreshCookieOptions.
 */
export function getClearRefreshCookieOptions() {
  const { maxAge: _maxAge, ...rest } = getRefreshCookieOptions();
  return rest;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    cafeId: user.cafeId,
    branchId: user.branchId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    isOwner: user.isOwner,
    isPrimaryOwner: user.isPrimaryOwner,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

function signAccessToken(user, sessionId) {
  return jwt.sign(
    {
      sub: user.id,
      cafeId: user.cafeId,
      branchId: user.branchId,
      isOwner: user.isOwner,
      isPrimaryOwner: user.isPrimaryOwner,
      tokenVersion: user.tokenVersion,
      sid: sessionId,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
}

async function createSessionTokens(tx, user, meta = {}) {
  const rawRefreshToken = generateRandomToken(48);
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await tx.refreshToken.create({
    data: {
      userId: user.id,
      cafeId: user.cafeId,
      tokenHash,
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
    },
    select: { id: true },
  });

  const accessToken = signAccessToken(user, session.id);
  return { accessToken, rawRefreshToken, sessionId: session.id };
}

/**
 * Register a new cafe, its main branch, and its primary owner atomically.
 */
export async function registerCafe(input, meta = {}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const slug = createCafeSlug(input.cafeName);

  const result = await prisma.$transaction(async (tx) => {
    const cafe = await tx.cafe.create({
      data: {
        name: input.cafeName,
        slug,
        businessCategory: input.businessCategory,
        operatingStructure: input.operatingStructure,
        gstin: input.gstin ?? null,
        taxMode: input.taxMode,
      },
    });

    const mainBranch = await tx.branch.create({
      data: {
        cafeId: cafe.id,
        name: input.mainBranchName,
        code: 'MAIN',
        phone: input.branchPhone ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        state: input.state ?? null,
        pincode: input.pincode ?? null,
        isMain: true,
        isActive: true,
      },
    });

    const owner = await tx.user.create({
      data: {
        cafeId: cafe.id,
        branchId: mainBranch.id,
        fullName: input.ownerName,
        email: input.email,
        phone: input.phone ?? null,
        passwordHash,
        isOwner: true,
        isPrimaryOwner: true,
        isActive: true,
        lastLoginAt: new Date(),
      },
    });

    const { accessToken, rawRefreshToken } = await createSessionTokens(tx, owner, meta);

    return {
      cafe,
      branch: mainBranch,
      user: sanitizeUser(owner),
      accessToken,
      rawRefreshToken,
    };
  });

  return result;
}

/**
 * Authenticate a user by email and password.
 */
export async function login(input, meta = {}) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      cafe: true,
      branch: true,
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive || !user.cafe.isActive) {
    throw new AppError('Your account or cafe is currently inactive.', 403);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const { accessToken, rawRefreshToken } = await createSessionTokens(tx, updatedUser, meta);

    return {
      accessToken,
      rawRefreshToken,
      user: sanitizeUser(updatedUser),
      cafe: user.cafe,
      branch: user.branch,
    };
  });

  return result;
}

/**
 * Rotate a refresh token safely under concurrency.
 * Prevents two simultaneous requests from consuming the same token.
 */
export async function refreshSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing.', 401);
  }

  const tokenHash = hashToken(rawRefreshToken);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            cafe: true,
            branch: true,
          },
        },
      },
    });

    if (!existing) {
      throw new AppError('Invalid refresh token.', 401);
    }

    // Reuse detection: if a previously revoked token is presented again, revoke all sessions.
    if (existing.revokedAt !== null) {
      await tx.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.user.update({
        where: { id: existing.userId },
        data: { tokenVersion: { increment: 1 } },
      });
      throw new AppError('Refresh token reuse detected. All sessions revoked.', 401);
    }

    if (existing.expiresAt <= new Date()) {
      throw new AppError('Refresh token has expired.', 401);
    }

    if (!existing.user.isActive || !existing.user.cafe.isActive) {
      throw new AppError('Account or cafe is inactive.', 403);
    }

    // Atomic conditional update: only one concurrent request can claim this token.
    const claimed = await tx.refreshToken.updateMany({
      where: {
        id: existing.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { revokedAt: new Date() },
    });

    if (claimed.count !== 1) {
      throw new AppError('Refresh token already consumed.', 401);
    }

    const { accessToken, rawRefreshToken: nextRefreshToken } = await createSessionTokens(
      tx,
      existing.user,
      meta
    );

    return {
      accessToken,
      rawRefreshToken: nextRefreshToken,
      user: sanitizeUser(existing.user),
      cafe: existing.user.cafe,
      branch: existing.user.branch,
    };
  });
}

/**
 * Revoke the current session's refresh token.
 * Identifies the session either by the refresh cookie tokenHash OR by the verified JWT's `sid`.
 */
export async function logoutCurrentSession({ rawRefreshToken, auth }) {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  }

  if (auth?.sid && auth?.userId) {
    await prisma.refreshToken.updateMany({
      where: {
        id: auth.sid,
        userId: auth.userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  }

  throw new AppError('Refresh cookie or authenticated session is required to log out.', 400);
}

/**
 * Revoke all refresh tokens for the user and increment tokenVersion for immediate access-token invalidation.
 */
export async function logoutAllSessions(userId) {
  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
  });
}

/**
 * Fetch the currently authenticated user's profile, cafe, and assigned branch.
 */
export async function getCurrentUser(userId, cafeId) {
  const user = await prisma.user.findFirst({
    where: { id: userId, cafeId },
    include: {
      cafe: true,
      branch: true,
    },
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return {
    user: sanitizeUser(user),
    cafe: user.cafe,
    branch: user.branch,
  };
}
