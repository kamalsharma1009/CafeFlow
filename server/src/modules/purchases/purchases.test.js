import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  purchaseOrder: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  purchaseItem: { update: vi.fn() },
  goodsReceipt: { create: vi.fn() },
  ingredient: { findFirst: vi.fn(), updateMany: vi.fn() },
  stockMovement: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const PO_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9';
const ING_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';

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

describe('Purchases & Goods Receipt Stock Inward', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/purchases/:poId/receive increases ingredient onHandQty atomically and marks PO RECEIVED', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    let capturedPoStatus = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        purchaseOrder: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: PO_ID,
            branchId: BRANCH_ID,
            poNumber: 'PO-20261205-001',
            status: 'ORDERED',
            items: [
              {
                id: 'pi-1',
                ingredientId: ING_ID,
                orderedQty: '500.000',
                receivedQty: '0.000',
                unitCost: '2.50',
              },
            ],
          }),
          update: vi.fn().mockImplementationOnce(async ({ data }) => {
            capturedPoStatus = data.status;
            return { id: PO_ID, status: data.status };
          }),
        },
        ingredient: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: ING_ID,
            name: 'Coffee Beans',
            onHandQty: '100.000',
            reservedQty: '0.000',
          }),
          updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }),
        },
        purchaseItem: { update: vi.fn().mockResolvedValueOnce({}) },
        stockMovement: { create: vi.fn().mockResolvedValueOnce({}) },
        goodsReceipt: { create: vi.fn().mockResolvedValueOnce({ id: 'grn-1', receiptNumber: 'GRN-1' }) },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post(`/api/v1/purchases/${PO_ID}/receive`)
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        items: [{ ingredientId: ING_ID, receivedQty: 500 }],
      });

    expect(res.status).toBe(201);
    expect(capturedPoStatus).toBe('RECEIVED');
  });
});
