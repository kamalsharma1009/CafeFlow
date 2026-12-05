import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
  order: { findFirst: vi.fn() },
  invoice: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), create: vi.fn() },
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const INVOICE_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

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

describe('Invoices & PDFKit Generation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/invoices splits GST into CGST and SGST for GST_REGULAR cafes', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    let capturedInvoice = null;
    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        order: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: ORDER_ID,
            branchId: BRANCH_ID,
            status: 'COMPLETED',
            subtotalAmount: '200.00',
            discountAmount: '0.00',
            taxAmount: '10.00',
            totalAmount: '210.00',
            cafe: { name: 'Brew & Co', taxMode: 'GST_REGULAR', gstin: '29ABCDE1234F1Z5' },
            branch: { name: 'Main', address: '12 MG Road', city: 'Bengaluru', state: 'KA', pincode: '560001' },
            customer: null,
            customerName: 'Guest',
            customerPhone: null,
            items: [
              {
                productName: 'Cappuccino',
                variantName: 'Large',
                quantity: 1,
                unitPrice: '200.00',
                taxRate: '5.00',
                lineTax: '10.00',
                lineTotal: '210.00',
              },
            ],
          }),
        },
        invoice: {
          create: vi.fn().mockImplementationOnce(async ({ data }) => {
            capturedInvoice = data;
            return { id: INVOICE_ID, ...data, items: data.items.create };
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ orderId: ORDER_ID });

    expect(res.status).toBe(201);
    expect(capturedInvoice.cgstAmount).toBe('5.00');
    expect(capturedInvoice.sgstAmount).toBe('5.00');
    expect(capturedInvoice.totalAmount).toBe('210.00');
  });

  it('GET /api/v1/invoices/:invoiceId/pdf streams a valid PDFKit document', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.branch.findFirst.mockResolvedValueOnce({ id: BRANCH_ID });
    mockPrisma.invoice.findFirst.mockResolvedValueOnce({
      id: INVOICE_ID,
      invoiceNumber: 'INV-20261205-ABC123',
      taxMode: 'GST_REGULAR',
      sellerName: 'Brew & Co - Main',
      sellerGstin: '29ABCDE1234F1Z5',
      sellerAddress: '12 MG Road, Bengaluru',
      buyerName: 'Priya',
      subtotalAmount: '200.00',
      cgstAmount: '5.00',
      sgstAmount: '5.00',
      totalAmount: '210.00',
      issuedAt: new Date(),
      items: [
        { description: 'Cappuccino (Large)', quantity: 1, unitPrice: '200.00', lineTotal: '210.00' },
      ],
    });

    const res = await request(app)
      .get(`/api/v1/invoices/${INVOICE_ID}/pdf`)
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(res.body).toString('ascii', 0, 5)).toBe('%PDF-');
  });
});

