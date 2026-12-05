import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';
import { hashToken } from '../../utils/crypto.js';

// Mock Prisma before importing app
const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  cafe: {
    findUnique: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  branch: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  refreshToken: {
    findUnique: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

describe('Auth Module & Session Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/health returns healthy when DB responds', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  it('POST /api/v1/auth/register-cafe creates cafe, main branch, and primary owner atomically and sets HttpOnly cookie', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);

    const createdCafe = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Brew & Co',
      slug: 'brew-co-abc123',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      taxMode: 'NO_GST',
      isActive: true,
    };
    const createdBranch = {
      id: '22222222-2222-4222-8222-222222222222',
      cafeId: createdCafe.id,
      name: 'Main Branch',
      code: 'MAIN',
      isMain: true,
      isActive: true,
    };
    const createdOwner = {
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: createdCafe.id,
      branchId: createdBranch.id,
      fullName: 'Aarav Sharma',
      email: 'aarav@brewco.in',
      phone: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      lastLoginAt: new Date(),
      createdAt: new Date(),
    };

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        cafe: { create: vi.fn().mockResolvedValueOnce(createdCafe) },
        branch: { create: vi.fn().mockResolvedValueOnce(createdBranch) },
        user: { create: vi.fn().mockResolvedValueOnce(createdOwner) },
        refreshToken: {
          create: vi.fn().mockResolvedValueOnce({ id: '44444444-4444-4444-8444-444444444444' }),
        },
      };
      return fn(tx);
    });

    const res = await request(app).post('/api/v1/auth/register-cafe').send({
      cafeName: 'Brew & Co',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      ownerName: 'Aarav Sharma',
      email: 'aarav@brewco.in',
      password: 'Password@123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.isOwner).toBe(true);
    expect(res.body.data.user.isPrimaryOwner).toBe(true);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.branch.isMain).toBe(true);

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain('cafeflow_refresh_token=');
    expect(cookies[0]).toContain('HttpOnly');
    expect(cookies[0]).toContain('Path=/api/v1/auth');
  });

  it('POST /api/v1/auth/register-cafe rejects client-supplied cafeId (strict Zod schema)', async () => {
    const res = await request(app).post('/api/v1/auth/register-cafe').send({
      cafeName: 'Brew & Co',
      ownerName: 'Aarav',
      email: 'aarav@brewco.in',
      password: 'Password@123',
      cafeId: '99999999-9999-4999-8999-999999999999',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/v1/auth/login authenticates valid credentials and sets refresh cookie', async () => {
    const passwordHash = await bcrypt.hash('Password@123', 4);
    const userRecord = {
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      fullName: 'Aarav Sharma',
      email: 'aarav@brewco.in',
      phone: null,
      passwordHash,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      lastLoginAt: new Date(),
      createdAt: new Date(),
      cafe: { id: '11111111-1111-4111-8111-111111111111', name: 'Brew & Co', isActive: true },
      branch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch', isMain: true },
    };

    mockPrisma.user.findUnique.mockResolvedValueOnce(userRecord);
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        user: { update: vi.fn().mockResolvedValueOnce(userRecord) },
        refreshToken: {
          create: vi.fn().mockResolvedValueOnce({ id: '44444444-4444-4444-8444-444444444444' }),
        },
      };
      return fn(tx);
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@brewco.in',
      password: 'Password@123',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie'][0]).toContain('cafeflow_refresh_token=');
  });

  it('POST /api/v1/auth/refresh rejects concurrent token consumption when atomic claim returns count 0', async () => {
    const rawToken = 'valid-refresh-token-value';
    const tokenHash = hashToken(rawToken);

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        refreshToken: {
          findUnique: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            userId: '33333333-3333-4333-8333-333333333333',
            cafeId: '11111111-1111-4111-8111-111111111111',
            tokenHash,
            revokedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
            user: {
              id: '33333333-3333-4333-8333-333333333333',
              cafeId: '11111111-1111-4111-8111-111111111111',
              isActive: true,
              cafe: { id: '11111111-1111-4111-8111-111111111111', isActive: true },
            },
          }),
          // Simulate another concurrent request already claimed it
          updateMany: vi.fn().mockResolvedValueOnce({ count: 0 }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`cafeflow_refresh_token=${rawToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('already consumed');
  });

  it('POST /api/v1/auth/refresh detects reuse of revoked token and revokes all user sessions', async () => {
    const rawToken = 'reused-refresh-token';
    const updateManyTokens = vi.fn().mockResolvedValueOnce({ count: 2 });
    const updateUser = vi.fn().mockResolvedValueOnce({});

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        refreshToken: {
          findUnique: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            userId: '33333333-3333-4333-8333-333333333333',
            revokedAt: new Date(Date.now() - 10_000),
            expiresAt: new Date(Date.now() + 60_000),
            user: { id: '33333333-3333-4333-8333-333333333333', isActive: true, cafe: { isActive: true } },
          }),
          updateMany: updateManyTokens,
        },
        user: { update: updateUser },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`cafeflow_refresh_token=${rawToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('reuse detected');
    expect(updateManyTokens).toHaveBeenCalledTimes(1);
    expect(updateUser).toHaveBeenCalledWith({
      where: { id: '33333333-3333-4333-8333-333333333333' },
      data: { tokenVersion: { increment: 1 } },
    });
  });

  it('POST /api/v1/auth/logout revokes session using Bearer sid when cookie is absent', async () => {
    const token = jwt.sign(
      {
        sub: '33333333-3333-4333-8333-333333333333',
        cafeId: '11111111-1111-4111-8111-111111111111',
        sid: '44444444-4444-4444-8444-444444444444',
        tokenVersion: 1,
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );

    mockPrisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 1 });

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        id: '44444444-4444-4444-8444-444444444444',
        userId: '33333333-3333-4333-8333-333333333333',
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('GET /api/v1/auth/me rejects access token immediately when tokenVersion has been incremented', async () => {
    const staleToken = jwt.sign(
      {
        sub: '33333333-3333-4333-8333-333333333333',
        cafeId: '11111111-1111-4111-8111-111111111111',
        sid: '44444444-4444-4444-8444-444444444444',
        tokenVersion: 1,
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: '11111111-1111-4111-8111-111111111111',
      branchId: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 2, // Incremented by logout-all
      cafe: { id: '11111111-1111-4111-8111-111111111111', isActive: true },
    });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${staleToken}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('Session has been revoked');
  });
});
