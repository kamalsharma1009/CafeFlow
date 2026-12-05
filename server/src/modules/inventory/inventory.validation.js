import { z } from 'zod';

const qtySchema = z.coerce.number().positive('Quantity must be greater than 0').max(10000000);
const nonNegQtySchema = z.coerce.number().min(0, 'Quantity cannot be negative').max(10000000);

export const listIngredientsSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    lowStockOnly: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  }),
};

export const createIngredientSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      name: z.string().trim().min(1, 'Ingredient name is required').max(120),
      sku: z.string().trim().max(60).optional().nullable(),
      unit: z.enum(['GRAM', 'KG', 'ML', 'LITER', 'PIECE']).default('GRAM'),
      openingStock: nonNegQtySchema.default(0),
      reorderLevel: nonNegQtySchema.default(0),
      costPerUnit: nonNegQtySchema.default(0),
    })
    .strict(),
};

export const createAdjustmentSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      ingredientId: z.string().uuid('Valid ingredientId is required'),
      adjustmentType: z.enum(['INCREASE', 'DECREASE']),
      quantity: qtySchema,
      reason: z.string().trim().min(2, 'Reason is required').max(300),
    })
    .strict(),
};

export const createWastageSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      ingredientId: z.string().uuid('Valid ingredientId is required'),
      quantity: qtySchema,
      reason: z.string().trim().min(2, 'Reason is required').max(300),
    })
    .strict(),
};

export const listMovementsSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    ingredientId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  }),
};

