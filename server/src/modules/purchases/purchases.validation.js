import { z } from 'zod';

export const poIdParamSchema = {
  params: z.object({ poId: z.string().uuid('Invalid purchase order ID') }),
};

export const createPurchaseOrderSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      supplierId: z.string().uuid('Valid supplierId is required'),
      notes: z.string().trim().max(1000).optional().nullable(),
      items: z
        .array(
          z
            .object({
              ingredientId: z.string().uuid(),
              orderedQty: z.coerce.number().positive().max(1000000),
              unitCost: z.coerce.number().min(0).max(1000000),
            })
            .strict()
        )
        .min(1)
        .max(100),
    })
    .strict(),
};

export const receiveGoodsSchema = {
  params: poIdParamSchema.params,
  body: z
    .object({
      notes: z.string().trim().max(1000).optional().nullable(),
      items: z
        .array(
          z
            .object({
              ingredientId: z.string().uuid(),
              receivedQty: z.coerce.number().positive().max(1000000),
            })
            .strict()
        )
        .min(1)
        .max(100),
    })
    .strict(),
};

