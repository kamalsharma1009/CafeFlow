import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  cafe: { findUnique: vi.fn(), update: vi.fn() },
  branch: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
  user: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  refreshToken: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_A_ID = '11111111-1111-4111-8111-111111111111';
const CAFE_B_BRANCH_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OWNER_A_ID = '33333333-3333-4333-8333-333333333333';

function signTokenFor(user) {
  return jwt.sign(
    {
      sub: user.id,
      cafeId: user.cafeId,
      branchId: user.branchId,
      isOwner: user.isOwner,
      isPrimaryOwner: user.isPrimaryOwner,
      tokenVersion: user.tokenVersion,
      sid: '44444444-4444-4444-8444-444444444444',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
}

describe('Tenant Isolation & Branch Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated access to /api/v1/branches', async () => {
    const res = await request(app).get('/api/v1/branches');
    expect(res.status).toBe(401);
  });

  it('returns 404 when Cafe A tries to access Cafe B branch', async () => {
    const ownerA = {
      id: OWNER_A_ID,
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(ownerA);
    // Scoped lookup by { id: CAFE_B_BRANCH_ID, cafeId: CAFE_A_ID } returns null
    mockPrisma.branch.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .get(`/api/v1/branches/${CAFE_B_BRANCH_ID}`)
      .set('Authorization', `Bearer ${signTokenFor(ownerA)}`);

    expect(res.status).toBe(404);
    expect(mockPrisma.branch.findFirst).toHaveBeenCalledWith({
      where: { id: CAFE_B_BRANCH_ID, cafeId: CAFE_A_ID },
    });
  });

  it('prevents non-owner employee from creating a branch (403)', async () => {
    const employeeA = {
      id: '55555555-5555-4555-8555-555555555555',
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: false,
      isPrimaryOwner: false,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(employeeA);

    const res = await request(app)
      .post('/api/v1/branches')
      .set('Authorization', `Bearer ${signTokenFor(employeeA)}`)
      .send({ name: 'Indiranagar', code: 'IND01' });

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Owner access is required');
  });

  it('prevents deactivating the main branch', async () => {
    const ownerA = {
      id: OWNER_A_ID,
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    const mainBranchId = '22222222-2222-4222-8222-222222222222';
    mockPrisma.user.findUnique.mockResolvedValueOnce(ownerA);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({
      id: mainBranchId,
      cafeId: CAFE_A_ID,
      name: 'Main Branch',
      isMain: true,
      isActive: true,
    });

    const res = await request(app)
      .patch(`/api/v1/branches/${mainBranchId}`)
      .set('Authorization', `Bearer ${signTokenFor(ownerA)}`)
      .send({ isActive: false });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('main branch cannot be deactivated');
  });
});
