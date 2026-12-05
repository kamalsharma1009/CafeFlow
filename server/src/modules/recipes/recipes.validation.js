import { z } from 'zod';

const recipeItemInputSchema = z
  .object({
    ingredientId: z.string().uuid('Valid ingredientId is required'),
    quantity: z.coerce.number().positive('Ingredient quantity must be greater than 0').max(1000000),
  })
  .strict();

export const recipeIdParamSchema = {
  params: z.object({
    recipeId: z.string().uuid('Invalid recipe ID'),
  }),
};

export const listRecipesSchema = {
  query: z.object({
    productId: z.string().uuid().optional(),
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  }),
};

export const createRecipeSchema = {
  body: z
    .object({
      productId: z.string().uuid('Valid productId is required'),
      variantId: z.string().uuid().optional().nullable(),
      notes: z.string().trim().max(300).optional().nullable(),
      isActive: z.boolean().default(true),
      items: z.array(recipeItemInputSchema).min(1, 'At least one ingredient is required').max(50),
    })
    .strict(),
};

export const updateRecipeSchema = {
  params: recipeIdParamSchema.params,
  body: z
    .object({
      notes: z.string().trim().max(300).nullable().optional(),
      isActive: z.boolean().optional(),
      items: z.array(recipeItemInputSchema).min(1).max(50).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

