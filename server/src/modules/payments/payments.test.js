import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  order: { findFirst: vi.fn(), update: vi.fn() },
  payment: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  refund: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const PAYMENT_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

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

describe('Payments, Split Payments, Refunds & Webhooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/payments supports partial/split payment and updates order to PARTIALLY_PAID', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    let updatedOrderData = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: ORDER_ID,
            cafeId: CAFE_ID,
            branchId: BRANCH_ID,
            orderNumber: 'ORD-1',
            status: 'ACCEPTED',
            totalAmount: '500.00',
            paidAmount: '0.00',
          }),
          update: vi.fn().mockImplementationOnce(async ({ data }) => {
            updatedOrderData = data;
          }),
        },
        payment: {
          create: vi.fn().mockResolvedValueOnce({
            id: PAYMENT_ID,
            amount: '200.00',
            method: 'CASH',
            status: 'SUCCEEDED',
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ orderId: ORDER_ID, method: 'CASH', amount: 200 });

    expect(res.status).toBe(201);
    expect(updatedOrderData.paidAmount).toBe('200.00');
    expect(updatedOrderData.paymentStatus).toBe('PARTIALLY_PAID');
  });

  it('POST /api/v1/payments rejects overpayment beyond remaining order balance (409)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: ORDER_ID,
            cafeId: CAFE_ID,
            branchId: BRANCH_ID,
            status: 'ACCEPTED',
            totalAmount: '500.00',
            paidAmount: '300.00',
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ orderId: ORDER_ID, method: 'UPI', amount: 250 });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('exceeds remaining balance');
  });

  it('POST /api/v1/payments/refunds processes partial refund and updates order to PARTIALLY_REFUNDED', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    let updatedOrderData = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        payment: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: PAYMENT_ID,
            orderId: ORDER_ID,
            amount: '500.00',
            status: 'SUCCEEDED',
            order: { id: ORDER_ID, totalAmount: '500.00', paidAmount: '500.00' },
            refunds: [],
          }),
          update: vi.fn(),
        },
        refund: {
          create: vi.fn().mockResolvedValueOnce({
            id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
            amount: '150.00',
            status: 'SUCCEEDED',
          }),
        },
        order: {
          update: vi.fn().mockImplementationOnce(async ({ data }) => {
            updatedOrderData = data;
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/payments/refunds')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ paymentId: PAYMENT_ID, amount: 150, reason: 'Item out of stock' });

    expect(res.status).toBe(201);
    expect(updatedOrderData.paidAmount).toBe('350.00');
    expect(updatedOrderData.paymentStatus).toBe('PARTIALLY_REFUNDED');
  });

  it('POST /api/v1/payments/webhooks/razorpay rejects invalid HMAC signature (401)', async () => {
    env.RAZORPAY_WEBHOOK_SECRET = 'test-razorpay-webhook-secret';

    const res = await request(app)
      .post('/api/v1/payments/webhooks/razorpay')
      .set('x-razorpay-signature', 'invalid-signature')
      .send({ event: 'payment.captured' });

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('Invalid webhook signature');
  });

  it('POST /api/v1/payments/webhooks/razorpay settles pending payment on valid HMAC signature', async () => {
    env.RAZORPAY_WEBHOOK_SECRET = 'test-razorpay-webhook-secret';
    const payload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_123', order_id: 'order_rzp_123' },
        },
      },
    };
    const rawBody = JSON.stringify(payload);
    const validSig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    let updatedOrderData = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        payment: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: PAYMENT_ID,
            orderId: ORDER_ID,
            amount: '500.00',
            status: 'PENDING',
            order: { id: ORDER_ID, totalAmount: '500.00', paidAmount: '0.00' },
          }),
          updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
        },
        order: {
          update: vi.fn().mockImplementationOnce(async ({ data }) => {
            updatedOrderData = data;
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/payments/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .send(rawBody);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('SUCCEEDED');
    expect(updatedOrderData.paidAmount).toBe('500.00');
    expect(updatedOrderData.paymentStatus).toBe('PAID');
  });
});

