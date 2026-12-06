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
  diningTable: { findFirst: vi.fn() },
  category: { findMany: vi.fn() },
  product: { findMany: vi.fn() },
  addon: { findMany: vi.fn() },
  qrCode: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  order: { findFirst: vi.fn(), create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const TABLE_ID = '55555555-5555-4555-8555-555555555555';
const QR_ID = '66666666-6666-4666-8666-666666666666';
const PRODUCT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VALID_TOKEN = 'unguessable_qr_token_with_256_bits_of_entropy_value';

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

describe('QR Codes & Public Guest Ordering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/qr creates an unguessable TABLE QR code', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // tenantContext
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID }); // createQrCode
    mockPrisma.diningTable.findFirst.mockResolvedValueOnce({ id: TABLE_ID, tableNumber: 'T-01' });
    mockPrisma.qrCode.create.mockImplementationOnce(async ({ data }) => ({
      id: QR_ID,
      ...data,
    }));

    const res = await request(app)
      .post('/api/v1/qr')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ type: 'TABLE', tableId: TABLE_ID, label: 'Table 1 QR' });

    expect(res.status).toBe(201);
    expect(res.body.data.qrCode.token.length).toBeGreaterThanOrEqual(32);
    expect(res.body.data.qrCode.type).toBe('TABLE');
  });

  it('GET /api/v1/public/qr/:token/menu rejects inactive QR codes (404)', async () => {
    mockPrisma.qrCode.findUnique.mockResolvedValueOnce({
      id: QR_ID,
      isActive: false,
      cafe: { isActive: true },
      branch: { isActive: true },
    });

    const res = await request(app).get(`/api/v1/public/qr/${VALID_TOKEN}/menu`);
    expect(res.status).toBe(404);
  });

  it('GET /api/v1/public/qr/:token/menu returns menu and updates lastScannedAt', async () => {
    mockPrisma.qrCode.findUnique.mockResolvedValueOnce({
      id: QR_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      tableId: TABLE_ID,
      type: 'TABLE',
      isActive: true,
      cafe: { id: CAFE_ID, name: 'Brew & Co', slug: 'brew-co', currency: 'INR', isActive: true },
      branch: { id: BRANCH_ID, name: 'Main Branch', isActive: true },
      table: { id: TABLE_ID, tableNumber: 'T-01', capacity: 4, isActive: true },
    });
    mockPrisma.qrCode.update.mockResolvedValueOnce({});
    mockPrisma.category.findMany.mockResolvedValueOnce([]);
    mockPrisma.addon.findMany.mockResolvedValueOnce([]);

    const res = await request(app).get(`/api/v1/public/qr/${VALID_TOKEN}/menu`);
    expect(res.status).toBe(200);
    expect(res.body.data.cafe.name).toBe('Brew & Co');
    expect(res.body.data.table.tableNumber).toBe('T-01');
  });

  it('POST /api/v1/public/qr/:token/orders creates a DINE_IN QR order using central order engine', async () => {
    mockPrisma.qrCode.findUnique.mockResolvedValueOnce({
      id: QR_ID,
      cafeId: CAFE_ID,
      branchId: BRANCH_ID,
      tableId: TABLE_ID,
      type: 'TABLE',
      isActive: true,
      cafe: { id: CAFE_ID, isActive: true },
      branch: { id: BRANCH_ID, isActive: true },
      table: { id: TABLE_ID, isActive: true },
    });
    mockPrisma.cafe.findUnique.mockResolvedValueOnce({
      id: CAFE_ID,
      taxMode: 'NO_GST',
      isActive: true,
    });
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.diningTable.findFirst.mockResolvedValueOnce({ id: TABLE_ID });
    mockPrisma.product.findMany.mockResolvedValueOnce([
      {
        id: PRODUCT_ID,
        cafeId: CAFE_ID,
        name: 'Cold Coffee',
        basePrice: '180.00',
        taxRate: '0.00',
        variants: [],
      },
    ]);

    let capturedOrder = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        customer: {
          create: vi.fn().mockResolvedValueOnce({ id: '88888888-8888-4888-8888-888888888888' }),
        },
        order: {
          create: vi.fn().mockImplementationOnce(async ({ data }) => {
            capturedOrder = data;
            return { id: '77777777-7777-4777-8777-777777777777', ...data };
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post(`/api/v1/public/qr/${VALID_TOKEN}/orders`)
      .send({
        customerName: 'Rohan',
        items: [{ productId: PRODUCT_ID, quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(capturedOrder.source).toBe('QR');
    expect(capturedOrder.type).toBe('DINE_IN');
    expect(capturedOrder.tableId).toBe(TABLE_ID);
    expect(capturedOrder.qrCodeId).toBe(QR_ID);
    expect(capturedOrder.totalAmount).toBe('360.00');
  });
});

