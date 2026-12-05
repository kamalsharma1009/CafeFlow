import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  ingredient: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  recipe: { findMany: vi.fn() },
  stockReservation: { findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  stockMovement: { findMany: vi.fn(), count: vi.fn(), create: vi.fn() },
  stockAdjustment: { create: vi.fn() },
  wastageRecord: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const {
  reserveStockForOrder,
  consumeReservedStockForOrder,
  releaseReservedStockForOrder,
  recordPostPrepCancellationWastage,
} = await import('./inventory.service.js');

const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';
const PRODUCT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ING_BEANS_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
const ORDER_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

function makeOwner() {
  return {
    id: USER_ID,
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

describe('Inventory Engine & Stock Concurrency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/inventory/ingredients computes availableQty = onHand - reserved and low-stock flag', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.ingredient.findMany.mockResolvedValueOnce([
      {
        id: ING_BEANS_ID,
        name: 'Coffee Beans',
        unit: 'GRAM',
        onHandQty: '100.000',
        reservedQty: '36.000',
        reorderLevel: '70.000',
      },
    ]);

    const res = await request(app)
      .get('/api/v1/inventory/ingredients')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.ingredients[0].availableQty).toBe('64.000');
    expect(res.body.data.ingredients[0].isLowStock).toBe(true);
  });

  it('POST /api/v1/inventory/adjustments blocks DECREASE below available stock (409)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        ingredient: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: ING_BEANS_ID,
            cafeId: CAFE_ID,
            branchId: BRANCH_ID,
            name: 'Coffee Beans',
            onHandQty: '50.000',
            reservedQty: '36.000', // available = 14
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/inventory/adjustments')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        ingredientId: ING_BEANS_ID,
        adjustmentType: 'DECREASE',
        quantity: 20,
        reason: 'Manual count correction',
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('Available stock is 14');
  });

  it('reserveStockForOrder reserves recipe ingredients and rejects overselling / CAS conflicts', async () => {
    const tx = {
      recipe: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            productId: PRODUCT_ID,
            variantId: null,
            items: [{ ingredientId: ING_BEANS_ID, quantity: '18.000' }],
          },
        ]),
      },
      ingredient: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            id: ING_BEANS_ID,
            cafeId: CAFE_ID,
            branchId: BRANCH_ID,
            name: 'Coffee Beans',
            onHandQty: '100.000',
            reservedQty: '0.000',
          },
        ]),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
      },
      stockReservation: { create: vi.fn().mockResolvedValueOnce({}) },
      stockMovement: { create: vi.fn().mockResolvedValueOnce({}) },
    };

    await reserveStockForOrder(tx, {
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      orderId: ORDER_ID,
      orderItems: [{ productId: PRODUCT_ID, variantId: null, quantity: 2 }],
      userId: USER_ID,
    });

    expect(tx.ingredient.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { onHandQty: '100.000', reservedQty: '36.000' },
      })
    );
    expect(tx.stockReservation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ quantity: '36.000', status: 'RESERVED' }),
      })
    );
  });

  it('reserveStockForOrder throws 409 when CAS updateMany detects concurrent stock change', async () => {
    const tx = {
      recipe: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            productId: PRODUCT_ID,
            variantId: null,
            items: [{ ingredientId: ING_BEANS_ID, quantity: '18.000' }],
          },
        ]),
      },
      ingredient: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            id: ING_BEANS_ID,
            cafeId: CAFE_ID,
            branchId: BRANCH_ID,
            name: 'Coffee Beans',
            onHandQty: '100.000',
            reservedQty: '0.000',
          },
        ]),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 0 }),
      },
    };

    await expect(
      reserveStockForOrder(tx, {
        cafeId: CAFE_ID,
        branchId: BRANCH_ID,
        orderId: ORDER_ID,
        orderItems: [{ productId: PRODUCT_ID, variantId: null, quantity: 2 }],
        userId: USER_ID,
      })
    ).rejects.toThrow('Concurrent stock update detected');
  });

  it('consumeReservedStockForOrder deducts onHandQty and reservedQty atomically', async () => {
    const tx = {
      stockReservation: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            id: 'res-1',
            ingredientId: ING_BEANS_ID,
            quantity: '36.000',
            status: 'RESERVED',
            ingredient: {
              id: ING_BEANS_ID,
              cafeId: CAFE_ID,
              branchId: BRANCH_ID,
              name: 'Coffee Beans',
              onHandQty: '100.000',
              reservedQty: '36.000',
            },
          },
        ]),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
      },
      ingredient: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }) },
      stockMovement: { create: vi.fn().mockResolvedValueOnce({}) },
    };

    await consumeReservedStockForOrder(tx, {
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      orderId: ORDER_ID,
      userId: USER_ID,
    });

    expect(tx.ingredient.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { onHandQty: '64.000', reservedQty: '0.000' },
      })
    );
    expect(tx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'CONSUMPTION', quantityDelta: '-36.000' }),
      })
    );
  });

  it('releaseReservedStockForOrder releases reservedQty on pre-prep cancellation', async () => {
    const tx = {
      stockReservation: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            id: 'res-1',
            ingredientId: ING_BEANS_ID,
            quantity: '36.000',
            status: 'RESERVED',
            ingredient: {
              id: ING_BEANS_ID,
              cafeId: CAFE_ID,
              branchId: BRANCH_ID,
              name: 'Coffee Beans',
              onHandQty: '100.000',
              reservedQty: '36.000',
            },
          },
        ]),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
      },
      ingredient: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }) },
      stockMovement: { create: vi.fn().mockResolvedValueOnce({}) },
    };

    await releaseReservedStockForOrder(tx, {
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      orderId: ORDER_ID,
      userId: USER_ID,
    });

    expect(tx.ingredient.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { onHandQty: '100.000', reservedQty: '0.000' },
      })
    );
  });

  it('recordPostPrepCancellationWastage consumes stock and creates WastageRecord', async () => {
    const tx = {
      stockReservation: {
        findMany: vi.fn().mockResolvedValueOnce([
          {
            id: 'res-1',
            ingredientId: ING_BEANS_ID,
            quantity: '36.000',
            status: 'RESERVED',
            ingredient: {
              id: ING_BEANS_ID,
              cafeId: CAFE_ID,
              branchId: BRANCH_ID,
              name: 'Coffee Beans',
              onHandQty: '100.000',
              reservedQty: '36.000',
            },
          },
        ]),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
      },
      ingredient: { updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }) },
      stockMovement: { create: vi.fn().mockResolvedValueOnce({}) },
      wastageRecord: { create: vi.fn().mockResolvedValueOnce({}) },
    };

    await recordPostPrepCancellationWastage(tx, {
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      orderId: ORDER_ID,
      userId: USER_ID,
      reason: 'Customer left after prep started',
    });

    expect(tx.wastageRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ orderId: ORDER_ID, quantity: '36.000' }),
      })
    );
  });
});

