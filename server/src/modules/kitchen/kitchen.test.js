import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockEmitOrderStatusUpdated = vi.fn();

vi.mock('../../sockets/index.js', () => ({
  emitOrderCreated: vi.fn(),
  emitOrderStatusUpdated: mockEmitOrderStatusUpdated,
}));

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  order: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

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

describe('Kitchen Display System (KDS) Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/kitchen/orders returns FIFO active kitchen orders for the branch', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // tenantContext
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // listKitchenOrders
    mockPrisma.order.findMany.mockResolvedValueOnce([
      { id: ORDER_ID, orderNumber: 'ORD-1', status: 'ACCEPTED', items: [] },
    ]);

    const res = await request(app)
      .get('/api/v1/kitchen/orders')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.orders).toHaveLength(1);
    expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'asc' },
      })
    );
  });

  it('PATCH /api/v1/kitchen/orders/:orderId/accept transitions PENDING -> ACCEPTED and emits Socket.IO event', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    const updatedOrder = {
      id: ORDER_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      orderNumber: 'ORD-1',
      status: 'ACCEPTED',
      updatedAt: new Date(),
    };

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          findFirst: vi
            .fn()
            .mockResolvedValueOnce({ id: ORDER_ID, branchId: BRANCH_ID, status: 'PENDING', items: [] })
            .mockResolvedValueOnce(updatedOrder),
          updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
        },
        orderStatusHistory: { create: vi.fn().mockResolvedValueOnce({}) },
      };
      return fn(tx);
    });

    const res = await request(app)
      .patch(`/api/v1/kitchen/orders/${ORDER_ID}/accept`)
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.order.status).toBe('ACCEPTED');
    expect(mockEmitOrderStatusUpdated).toHaveBeenCalledWith(updatedOrder, 'PENDING');
  });
});

