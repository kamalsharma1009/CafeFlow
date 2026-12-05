import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  order: { findMany: vi.fn() },
  orderItem: { findMany: vi.fn() },
  payment: { aggregate: vi.fn(), findMany: vi.fn() },
  ingredient: { findMany: vi.fn() },
  diningTable: { count: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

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

describe('Dashboard & Reports Analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/dashboard/summary aggregates daily orders, revenue, and low-stock count', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.order.findMany.mockResolvedValueOnce([
      { status: 'COMPLETED', totalAmount: '250.00' },
      { status: 'PREPARING', totalAmount: '150.00' },
      { status: 'CANCELLED', totalAmount: '100.00' },
    ]);
    mockPrisma.payment.aggregate.mockResolvedValueOnce({ _sum: { amount: '250.00' } });
    mockPrisma.ingredient.findMany.mockResolvedValueOnce([
      { onHandQty: '20.000', reservedQty: '5.000', reorderLevel: '50.000' },
    ]);
    mockPrisma.diningTable.count.mockResolvedValueOnce(8);

    const res = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalOrders).toBe(3);
    expect(res.body.data.summary.grossRevenue).toBe('400.00');
    expect(res.body.data.summary.collectedPayments).toBe('250.00');
    expect(res.body.data.summary.lowStockIngredientsCount).toBe(1);
    expect(res.body.data.summary.activeTablesCount).toBe(8);
  });

  it('GET /api/v1/reports/top-products ranks best-selling items', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.orderItem.findMany.mockResolvedValueOnce([
      { productId: 'p1', productName: 'Cappuccino', quantity: 5, lineTotal: '800.00' },
      { productId: 'p2', productName: 'Brownie', quantity: 2, lineTotal: '240.00' },
      { productId: 'p1', productName: 'Cappuccino', quantity: 3, lineTotal: '480.00' },
    ]);

    const res = await request(app)
      .get('/api/v1/reports/top-products')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.products[0].productName).toBe('Cappuccino');
    expect(res.body.data.products[0].quantitySold).toBe(8);
    expect(res.body.data.products[0].revenue).toBe('1280.00');
  });
});

