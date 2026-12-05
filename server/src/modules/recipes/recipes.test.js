import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  product: { findFirst: vi.fn() },
  productVariant: { findFirst: vi.fn() },
  ingredient: { findMany: vi.fn() },
  recipe: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  recipeItem: { deleteMany: vi.fn(), createMany: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const PRODUCT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ING_BEANS_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
const ING_MILK_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';

function makeOwner() {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    cafeId: CAFE_ID,
    branchId: BRANCH_ID,
    isOwner: true,
    isPrimaryOwner: true,
    isActive: true,
    tokenVersion: 1,
    cafe: { id: CAFE_ID, isActive: true },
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

describe('Recipes Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/recipes creates a recipe with ingredient quantities', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        product: { findFirst: vi.fn().mockResolvedValueOnce({ id: PRODUCT_ID }) },
        recipe: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          create: vi.fn().mockResolvedValueOnce({
            id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            cafeId: CAFE_ID,
            productId: PRODUCT_ID,
            items: [
              { ingredientId: ING_BEANS_ID, quantity: '18.000' },
              { ingredientId: ING_MILK_ID, quantity: '180.000' },
            ],
          }),
        },
        ingredient: {
          findMany: vi.fn().mockResolvedValueOnce([{ id: ING_BEANS_ID }, { id: ING_MILK_ID }]),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/recipes')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        productId: PRODUCT_ID,
        items: [
          { ingredientId: ING_BEANS_ID, quantity: 18 },
          { ingredientId: ING_MILK_ID, quantity: 180 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.recipe.items).toHaveLength(2);
  });

  it('POST /api/v1/recipes rejects duplicate ingredients in the same recipe (400)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    const res = await request(app)
      .post('/api/v1/recipes')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        productId: PRODUCT_ID,
        items: [
          { ingredientId: ING_BEANS_ID, quantity: 18 },
          { ingredientId: ING_BEANS_ID, quantity: 10 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Duplicate ingredient');
  });
});

