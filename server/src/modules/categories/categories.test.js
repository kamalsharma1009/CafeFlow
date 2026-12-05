import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  category: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_A_ID = '11111111-1111-4111-8111-111111111111';
const CATEGORY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function makeOwner() {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    cafeId: CAFE_A_ID,
    branchId: null,
    isOwner: true,
    isPrimaryOwner: true,
    isActive: true,
    tokenVersion: 1,
    cafe: { id: CAFE_A_ID, isActive: true },
  };
}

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

describe('Categories Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/categories creates a category for the authenticated cafe', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.category.findFirst.mockResolvedValueOnce(null);
    mockPrisma.category.create.mockResolvedValueOnce({
      id: CATEGORY_ID,
      cafeId: CAFE_A_ID,
      name: 'Hot Beverages',
      sortOrder: 1,
      isActive: true,
    });

    const res = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ name: 'Hot Beverages', sortOrder: 1 });

    expect(res.status).toBe(201);
    expect(res.body.data.category.name).toBe('Hot Beverages');
    expect(mockPrisma.category.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ cafeId: CAFE_A_ID, name: 'Hot Beverages' }),
      })
    );
  });

  it('POST /api/v1/categories rejects duplicate category name (409)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.category.findFirst.mockResolvedValueOnce({ id: CATEGORY_ID });

    const res = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ name: 'Hot Beverages' });

    expect(res.status).toBe(409);
  });

  it('GET /api/v1/categories/:categoryId returns 404 for another cafe category', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.category.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .get(`/api/v1/categories/${CATEGORY_ID}`)
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(404);
    expect(mockPrisma.category.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: CATEGORY_ID, cafeId: CAFE_A_ID },
      })
    );
  });

  it('DELETE /api/v1/categories/:categoryId refuses deletion when category has products (409)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.category.findFirst.mockResolvedValueOnce({
      id: CATEGORY_ID,
      cafeId: CAFE_A_ID,
      _count: { products: 3 },
    });

    const res = await request(app)
      .delete(`/api/v1/categories/${CATEGORY_ID}`)
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(409);
  });
});

