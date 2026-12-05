import { z } from 'zod';

export const categoryIdParamSchema = {
  params: z.object({
    categoryId: z.string().uuid('Invalid category ID'),
  }),
};

export const listCategoriesSchema = {
  query: z.object({
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => val === 'true'),
  }),
};

export const createCategorySchema = {
  body: z
    .object({
      name: z.string().trim().min(1, 'Category name is required').max(100),
      description: z.string().trim().max(300).optional().nullable(),
      sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
      isActive: z.boolean().default(true),
    })
    .strict(),
};

export const updateCategorySchema = {
  params: categoryIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      description: z.string().trim().max(300).nullable().optional(),
      sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

