import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  branch: { findFirst: vi.fn() },
  userRole: { findFirst: vi.fn() },
  employee: { findMany: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const PRIMARY_OWNER_ID = '33333333-3333-4333-8333-333333333333';
const STAFF_ID = '55555555-5555-4555-8555-555555555555';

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

describe('RBAC Permissions & Primary Owner Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks non-owner without employees:EDIT permission from updating user status (403)', async () => {
    const staff = {
      id: STAFF_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      isOwner: false,
      isPrimaryOwner: false,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(staff);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.userRole.findFirst.mockResolvedValueOnce(null);

    const res = await request(app)
      .patch(`/api/v1/users/${PRIMARY_OWNER_ID}/status`)
      .set('Authorization', `Bearer ${signToken(staff)}`)
      .send({ isActive: false });

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('employees:EDIT');
  });

  it('prevents deactivating or demoting the primary owner even by another owner (403)', async () => {
    const coOwner = {
      id: '66666666-6666-4666-8666-666666666666',
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      isOwner: true,
      isPrimaryOwner: false,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(coOwner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        user: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: PRIMARY_OWNER_ID,
            isPrimaryOwner: true,
            isOwner: true,
            isActive: true,
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .patch(`/api/v1/users/${PRIMARY_OWNER_ID}/status`)
      .set('Authorization', `Bearer ${signToken(coOwner)}`)
      .send({ isOwner: false });

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('primary owner cannot lose owner privileges');
  });

  it('creates an employee without a login account when createLogin is false', async () => {
    const owner = {
      id: PRIMARY_OWNER_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: CAFE_ID, isActive: true },
    };
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.auditLog.create.mockResolvedValueOnce({});

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        branch: { findFirst: vi.fn().mockResolvedValueOnce({ id: BRANCH_ID }) },
        employee: {
          create: vi.fn().mockResolvedValueOnce({
            id: 'emp-1',
            fullName: 'Ramesh Barista',
            designation: 'Barista',
            userId: null,
            user: null,
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/users/employees')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        branchId: BRANCH_ID,
        fullName: 'Ramesh Barista',
        designation: 'Barista',
        createLogin: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.employee.userId).toBeNull();
  });
});

