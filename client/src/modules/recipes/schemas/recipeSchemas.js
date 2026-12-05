import { z } from 'zod';

export const recipeSchema = z
  .object({
    productId: z.string().uuid('Please select a product'),
    variantId: z.string().optional().or(z.literal('')),
    notes: z.string().trim().max(300, 'Notes must not exceed 300 characters').optional().or(z.literal('')),
    isActive: z.boolean().default(true),
    items: z
      .array(
        z.object({
          ingredientId: z.string().uuid('Select an ingredient'),
          quantity: z.coerce
            .number({ invalid_type_error: 'Enter quantity' })
            .positive('Quantity must be greater than 0')
            .max(1000000),
        })
      )
      .min(1, 'At least one ingredient is required')
      .max(50, 'Maximum 50 ingredients per recipe'),
  })
  .superRefine((data, ctx) => {
    const seen = new Set();
    data.items.forEach((item, idx) => {
      if (!item.ingredientId) return;
      if (seen.has(item.ingredientId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', idx, 'ingredientId'],
          message: 'Duplicate ingredient in recipe',
        });
      }
      seen.add(item.ingredientId);
    });
  });
