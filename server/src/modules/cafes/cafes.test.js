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

function signToken(user) {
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

describe('Cafe Profile API & Primary Owner Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/cafes/current returns the authenticated cafe profile', async () => {
    const owner = {
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.cafe.findUnique.mockResolvedValueOnce({
      id: CAFE_A_ID,
      name: 'Brew & Co',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      _count: { branches: 1, users: 1 },
    });

    const res = await request(app)
      .get('/api/v1/cafes/current')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.cafe.id).toBe(CAFE_A_ID);
  });

  it('PATCH /api/v1/cafes/current rejects invalid GSTIN format', async () => {
    const owner = {
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    const res = await request(app)
      .patch('/api/v1/cafes/current')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ gstin: 'INVALID123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('PATCH /api/v1/cafes/current rejects non-owner access (403)', async () => {
    const staff = {
      id: '55555555-5555-4555-8555-555555555555',
      cafeId: CAFE_A_ID,
      branchId: null,
      isOwner: false,
      isPrimaryOwner: false,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_A_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(staff);

    const res = await request(app)
      .patch('/api/v1/cafes/current')
      .set('Authorization', `Bearer ${signToken(staff)}`)
      .send({ name: 'Hacked Cafe' });

    expect(res.status).toBe(403);
  });
});
