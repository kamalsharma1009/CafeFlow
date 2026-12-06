import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env.js';

const mockPrisma = {
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn() },
  category: { findFirst: vi.fn(), findMany: vi.fn() },
  product: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  productVariant: {
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
  },
  addon: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
};

const mockStorageService = {
  uploadProductImage: vi.fn(),
  isObjectStorageConfigured: vi.fn(() => true),
};

vi.mock('../../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

vi.mock('../../services/storage.service.js', () => mockStorageService);

const { createApp } = await import('../../app.js');
const app = createApp();

const CAFE_A_ID = '11111111-1111-4111-8111-111111111111';
const CATEGORY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PRODUCT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function makeOwner() {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    cafeId: CAFE_A_ID,
    branchId: null,
    isOwner: true,
    isPrimaryOwner: true,
    isActive: true,
    tokenVersion: 1,
    cafe: { id: CAFE_A_ID, isActive: true },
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

describe('Products, Variants, Addons & Menu Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/products creates a product with variants atomically', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    const createdProduct = {
      id: PRODUCT_ID,
      cafeId: CAFE_A_ID,
      categoryId: CATEGORY_ID,
      name: 'Cappuccino',
      foodType: 'VEG',
      basePrice: '160.00',
      taxRate: '5.00',
      variants: [
        { id: 'v1', name: 'Regular', price: '160.00', isDefault: true },
        { id: 'v2', name: 'Large', price: '210.00', isDefault: false },
      ],
      addons: [],
    };

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        category: { findFirst: vi.fn().mockResolvedValueOnce({ id: CATEGORY_ID }) },
        product: { create: vi.fn().mockResolvedValueOnce(createdProduct) },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        categoryId: CATEGORY_ID,
        name: 'Cappuccino',
        foodType: 'VEG',
        basePrice: 160,
        taxRate: 5,
        variants: [
          { name: 'Regular', price: 160, isDefault: true },
          { name: 'Large', price: 210, isDefault: false },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.product.name).toBe('Cappuccino');
    expect(res.body.data.product.variants).toHaveLength(2);
  });

  it('POST /api/v1/products rejects categoryId belonging to another cafe (404)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    mockPrisma.$transaction.mockImplementationOnce(async (fn) => {
      const tx = {
        category: { findFirst: vi.fn().mockResolvedValueOnce(null) },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        categoryId: CATEGORY_ID,
        name: 'Cappuccino',
        basePrice: 160,
      });

    expect(res.status).toBe(404);
  });

  it('POST /api/v1/products rejects multiple default variants (400)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        categoryId: CATEGORY_ID,
        name: 'Cappuccino',
        basePrice: 160,
        variants: [
          { name: 'Regular', price: 160, isDefault: true },
          { name: 'Large', price: 210, isDefault: true },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Only one variant can be marked as default');
  });

  it('POST /api/v1/products rejects negative basePrice (400)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({
        categoryId: CATEGORY_ID,
        name: 'Cappuccino',
        basePrice: -50,
      });

    expect(res.status).toBe(400);
  });

  it('POST /api/v1/addons creates a cafe-wide addon when productId is omitted', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.addon.create.mockResolvedValueOnce({
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      cafeId: CAFE_A_ID,
      productId: null,
      name: 'Oat Milk',
      price: '45.00',
    });

    const res = await request(app)
      .post('/api/v1/addons')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .send({ name: 'Oat Milk', price: 45 });

    expect(res.status).toBe(201);
    expect(res.body.data.addon.productId).toBeNull();
  });

  it('GET /api/v1/menu returns active categories and globalAddons scoped to cafe', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockPrisma.category.findMany.mockResolvedValueOnce([
      { id: CATEGORY_ID, name: 'Coffee', products: [] },
    ]);
    mockPrisma.addon.findMany.mockResolvedValueOnce([{ id: 'a1', name: 'Extra Shot', price: '40.00' }]);

    const res = await request(app)
      .get('/api/v1/menu')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.categories).toHaveLength(1);
    expect(res.body.data.globalAddons).toHaveLength(1);
  });

  it('POST /api/v1/products/upload-image returns 400 when no file is provided', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);

    const res = await request(app)
      .post('/api/v1/products/upload-image')
      .set('Authorization', `Bearer ${signToken(owner)}`);

    expect(res.status).toBe(400);
  });

  it('POST /api/v1/products/upload-image uploads image and returns imageUrl (201)', async () => {
    const owner = makeOwner();
    mockPrisma.user.findUnique.mockResolvedValueOnce(owner);
    mockStorageService.uploadProductImage.mockResolvedValueOnce({
      key: `cafes/${CAFE_A_ID}/products/sample.png`,
      imageUrl: `https://storage.example.com/uploads/cafes/${CAFE_A_ID}/products/sample.png`,
    });

    const res = await request(app)
      .post('/api/v1/products/upload-image')
      .set('Authorization', `Bearer ${signToken(owner)}`)
      .attach('image', Buffer.from('fake-png-bytes'), {
        filename: 'latte.png',
        contentType: 'image/png',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.imageUrl).toContain('sample.png');
    expect(mockStorageService.uploadProductImage).toHaveBeenCalledWith(
      expect.objectContaining({
        cafeId: CAFE_A_ID,
        mimeType: 'image/png',
      })
    );
  });
});

