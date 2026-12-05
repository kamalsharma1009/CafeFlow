import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  customer: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn() },
  customerConsent: { upsert: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const CUSTOMER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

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

describe('Customers CRM & Consents', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/customers creates customer with initial consents', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        customer: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          create: vi.fn().mockResolvedValueOnce({
            id: CUSTOMER_ID,
            cafeId: CAFE_ID,
            fullName: 'Priya Nair',
            phone: '9876543210',
            consents: [{ channel: 'WHATSAPP', purpose: 'RECEIPTS', granted: true }],
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        fullName: 'Priya Nair',
        phone: '9876543210',
        consents: [{ channel: 'WHATSAPP', purpose: 'RECEIPTS', granted: true }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.customer.consents).toHaveLength(1);
  });

  it('PUT /api/v1/customers/:customerId/consents updates consent preferences', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        customer: { findFirst: vi.fn().mockResolvedValueOnce({ id: CUSTOMER_ID }) },
        customerConsent: {
          upsert: vi.fn().mockResolvedValueOnce({
            channel: 'SMS',
            purpose: 'MARKETING',
            granted: false,
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .put(`/api/v1/customers/${CUSTOMER_ID}/consents`)
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ consents: [{ channel: 'SMS', purpose: 'MARKETING', granted: false }] });

    expect(res.status).toBe(200);
    expect(res.body.data.consents[0].granted).toBe(false);
  });
});

