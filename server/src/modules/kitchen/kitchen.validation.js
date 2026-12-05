import { z } from 'zod';

export const kitchenOrderIdParamSchema = {
  params: z.object({
    orderId: z.string().uuid('Invalid order ID'),
  }),
};

export const listKitchenOrdersSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    status: z.enum(['PENDING', 'ACCEPTED', 'PREPARING', 'READY']).optional(),
  }),
};

export const kitchenReasonSchema = {
  params: kitchenOrderIdParamSchema.params,
  body: z
    .object({
      reason: z.string().trim().max(300).optional().nullable(),
    })
    .strict()
    .default({}),
};

