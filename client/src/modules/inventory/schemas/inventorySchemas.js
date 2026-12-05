import { z } from 'zod';

export const createIngredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingredient name is required')
    .max(120, 'Name must not exceed 120 characters'),
  sku: z.string().trim().max(60, 'SKU must not exceed 60 characters').optional().or(z.literal('')),
  unit: z.enum(['GRAM', 'KG', 'ML', 'LITER', 'PIECE']).default('GRAM'),
  openingStock: z.coerce.number().min(0, 'Cannot be negative').max(10000000).default(0),
  reorderLevel: z.coerce.number().min(0, 'Cannot be negative').max(10000000).default(0),
  costPerUnit: z.coerce.number().min(0, 'Cannot be negative').max(10000000).default(0),
});

export const stockAdjustmentSchema = z.object({
  ingredientId: z.string().uuid('Select an ingredient'),
  adjustmentType: z.enum(['INCREASE', 'DECREASE']),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity' })
    .positive('Quantity must be greater than 0')
    .max(10000000),
  reason: z
    .string()
    .trim()
    .min(2, 'Reason must be at least 2 characters')
    .max(300, 'Reason must not exceed 300 characters'),
});

export const wastageSchema = z.object({
  ingredientId: z.string().uuid('Select an ingredient'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity' })
    .positive('Quantity must be greater than 0')
    .max(10000000),
  reason: z
    .string()
    .trim()
    .min(2, 'Reason must be at least 2 characters')
    .max(300, 'Reason must not exceed 300 characters'),
});
