import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  diningTable: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const TABLE_ID = '55555555-5555-4555-8555-555555555555';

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

describe('Dining Tables Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/tables creates a dining table in the verified branch', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // tenantContext
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // createTable
    mockPrisma.diningTable.findFirst.mockResolvedValueOnce(null);
    mockPrisma.diningTable.create.mockResolvedValueOnce({
      id: TABLE_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      tableNumber: 'T-01',
      capacity: 4,
      status: 'AVAILABLE',
      isActive: true,
    });

    const res = await request(app)
      .post('/api/v1/tables')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ tableNumber: 'T-01', capacity: 4 });

    expect(res.status).toBe(201);
    expect(res.body.data.table.tableNumber).toBe('T-01');
  });

  it('GET /api/v1/tables/:tableId returns 404 for a table belonging to another cafe', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.diningTable.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .get(`/api/v1/tables/${TABLE_ID}`)
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(404);
  });
});

