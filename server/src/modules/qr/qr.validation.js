import { z } from 'zod';

export const qrIdParamSchema = {
  params: z.object({
    qrId: z.string().uuid('Invalid QR code ID'),
  }),
};

export const qrTokenParamSchema = {
  params: z.object({
    token: z.string().trim().min(16, 'Invalid QR token').max(128),
  }),
};

export const qrOrderStatusParamSchema = {
  params: z.object({
    token: z.string().trim().min(16).max(128),
    orderId: z.string().uuid('Invalid order ID'),
  }),
};

export const listQrCodesSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    type: z.enum(['TABLE', 'GENERAL']).optional(),
  }),
};

export const createQrCodeSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      type: z.enum(['TABLE', 'GENERAL']).default('TABLE'),
      tableId: z.string().uuid().optional().nullable(),
      label: z.string().trim().max(100).optional().nullable(),
    })
    .strict()
    .refine((data) => (data.type === 'TABLE' ? Boolean(data.tableId) : !data.tableId), {
      message: 'tableId is required for TABLE QR codes and must be omitted for GENERAL QR codes.',
    }),
};

export const updateQrCodeSchema = {
  params: qrIdParamSchema.params,
  body: z
    .object({
      label: z.string().trim().max(100).nullable().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

export const guestOrderSchema = {
  params: qrTokenParamSchema.params,
  body: z
    .object({
      type: z.enum(['DINE_IN', 'TAKEAWAY']).optional(),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
      customerName: z.string().trim().max(120).optional().nullable(),
      customerPhone: z.string().trim().min(7).max(20).optional().nullable(),
      notes: z.string().trim().max(1000).optional().nullable(),
      items: z
        .array(
          z
            .object({
              productId: z.string().uuid(),
              variantId: z.string().uuid().optional().nullable(),
              quantity: z.coerce.number().int().min(1).max(50),
              addonIds: z.array(z.string().uuid()).max(20).default([]),
              notes: z.string().trim().max(300).optional().nullable(),
            })
            .strict()
        )
        .min(1, 'At least one item is required')
        .max(50),
    })
    .strict(),
};

