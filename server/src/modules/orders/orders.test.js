import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  cafe: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  product: { findMany: vi.fn() },
  addon: { findMany: vi.fn() },
  order: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  orderStatusHistory: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const PRODUCT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VARIANT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ADDON_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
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

describe('Central Order Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/orders rejects client-supplied pricing fields (400)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        items: [{ productId: PRODUCT_ID, quantity: 1 }],
        totalAmount: 1.0,
      });

    expect(res.status).toBe(400);
  });

  it('POST /api/v1/orders computes variant + addon + GST totals strictly from DB', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // tenantContext
    mockPrisma.cafe.findUnique.mockResolvedValueOnce({
      id: CAFE_ID,
      taxMode: 'GST_REGULAR',
      isActive: true,
    });
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // order branch check

    mockPrisma.product.findMany.mockResolvedValueOnce([
      {
        id: PRODUCT_ID,
        cafeId: CAFE_ID,
        name: 'Cappuccino',
        basePrice: '150.00',
        taxRate: '5.00',
        variants: [{ id: VARIANT_ID, name: 'Large', price: '200.00' }],
      },
    ]);
    mockPrisma.addon.findMany.mockResolvedValueOnce([
      { id: ADDON_ID, cafeId: CAFE_ID, productId: null, name: 'Oat Milk', price: '40.00' },
    ]);

    let capturedOrderData = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          create: vi.fn().mockImplementationOnce(async ({ data }) => {
            capturedOrderData = data;
            return { id: ORDER_ID, ...data, items: data.items.create };
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        source: 'POS',
        type: 'DINE_IN',
        items: [{ productId: PRODUCT_ID, variantId: VARIANT_ID, quantity: 2, addonIds: [ADDON_ID] }],
      });

    expect(res.status).toBe(201);
    // (200 + 40) * 2 = 480.00 subtotal; 5% GST = 24.00; total = 504.00
    expect(capturedOrderData.subtotalAmount).toBe('480.00');
    expect(capturedOrderData.taxAmount).toBe('24.00');
    expect(capturedOrderData.totalAmount).toBe('504.00');
  });

  it('POST /api/v1/orders returns existing order on idempotencyKey replay (200)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.order.findFirst.mockResolvedValueOnce({
      id: ORDER_ID,
      orderNumber: 'ORD-20261205-ABC123',
      totalAmount: '504.00',
    });

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        idempotencyKey: 'pos-idem-key-12345',
        items: [{ productId: PRODUCT_ID, quantity: 1 }],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.order.id).toBe(ORDER_ID);
  });

  it('PATCH /api/v1/orders/:orderId/status rejects invalid transition COMPLETED -> CANCELLED (409)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          findFirst: vi.fn().mockResolvedValueOnce({ id: ORDER_ID, status: 'COMPLETED' }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .patch(`/api/v1/orders/${ORDER_ID}/status`)
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ status: 'CANCELLED' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('Invalid order status transition');
  });

  it('POST /api/v1/orders auto-creates and links a CRM Customer when customerName/customerPhone is provided', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.cafe.findUnique.mockResolvedValueOnce({
      id: CAFE_ID,
      taxMode: 'NO_GST',
      isActive: true,
    });
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.product.findMany.mockResolvedValueOnce([
      {
        id: PRODUCT_ID,
        cafeId: CAFE_ID,
        name: 'Cappuccino',
        basePrice: '150.00',
        taxRate: '0.00',
        variants: [],
      },
    ]);

    const CUSTOMER_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    let capturedOrderData = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        customer: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          create: vi.fn().mockResolvedValueOnce({ id: CUSTOMER_ID }),
        },
        order: {
          create: vi.fn().mockImplementationOnce(async ({ data }) => {
            capturedOrderData = data;
            return { id: ORDER_ID, ...data };
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        source: 'POS',
        type: 'DINE_IN',
        customerName: 'Aarav',
        customerPhone: '9876543210',
        items: [{ productId: PRODUCT_ID, quantity: 1 }],
      });

    expect(res.status).toBe(201);
    expect(capturedOrderData.customerId).toBe(CUSTOMER_ID);
  });
});

