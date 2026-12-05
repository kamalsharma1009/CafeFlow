import { z } from 'zod';

const orderItemInputSchema = z
  .object({
    productId: z.string().uuid('Valid productId is required'),
    variantId: z.string().uuid().optional().nullable(),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(100),
    addonIds: z.array(z.string().uuid()).max(20).default([]),
    notes: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

export const orderIdParamSchema = {
  params: z.object({
    orderId: z.string().uuid('Invalid order ID'),
  }),
};

export const listOrdersSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    status: z
      .enum(['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'REJECTED', 'CANCELLED'])
      .optional(),
    paymentStatus: z
      .enum(['PENDING', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'])
      .optional(),
    source: z.enum(['POS', 'QR', 'ONLINE']).optional(),
    type: z.enum(['DINE_IN', 'TAKEAWAY', 'DELIVERY']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

export const createOrderSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      tableId: z.string().uuid().optional().nullable(),
      source: z.enum(['POS', 'QR', 'ONLINE']).default('POS'),
      type: z.enum(['DINE_IN', 'TAKEAWAY', 'DELIVERY']).default('DINE_IN'),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
      customerName: z.string().trim().max(120).optional().nullable(),
      customerPhone: z.string().trim().min(7).max(20).optional().nullable(),
      notes: z.string().trim().max(1000).optional().nullable(),
      items: z.array(orderItemInputSchema).min(1, 'At least one item is required').max(100),
    })
    .strict(),
};

export const updateOrderStatusSchema = {
  params: orderIdParamSchema.params,
  body: z
    .object({
      status: z.enum(['ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'REJECTED', 'CANCELLED']),
      reason: z.string().trim().max(300).optional().nullable(),
    })
    .strict(),
};

