import { z } from 'zod';

const priceSchema = z.coerce.number().min(0, 'Price cannot be negative').max(1000000);
const taxRateSchema = z.coerce.number().min(0, 'Tax rate cannot be negative').max(100);
const foodTypeEnum = z.enum(['VEG', 'NON_VEG', 'EGG', 'VEGAN']);
const imageUrlSchema = z
  .string()
  .trim()
  .max(2048, 'Image URL is too long')
  .refine(
    (val) => val === '' || /^https?:\/\/.+/i.test(val),
    'Image URL must start with http:// or https://'
  )
  .transform((val) => (val === '' ? null : val));

const inlineVariantSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    price: priceSchema,
    isDefault: z.boolean().default(false),
    isAvailable: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const productIdParamSchema = {
  params: z.object({
    productId: z.string().uuid('Invalid product ID'),
  }),
};

export const variantParamsSchema = {
  params: z.object({
    productId: z.string().uuid('Invalid product ID'),
    variantId: z.string().uuid('Invalid variant ID'),
  }),
};

export const listProductsSchema = {
  query: z.object({
    categoryId: z.string().uuid().optional(),
    foodType: foodTypeEnum.optional(),
    search: z.string().trim().max(100).optional(),
    isAvailable: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true')),
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

export const createProductSchema = {
  body: z
    .object({
      categoryId: z.string().uuid('Valid categoryId is required'),
      name: z.string().trim().min(1, 'Product name is required').max(150),
      description: z.string().trim().max(2000).optional().nullable(),
      imageUrl: imageUrlSchema.optional().nullable(),
      sku: z.string().trim().max(60).optional().nullable(),
      foodType: foodTypeEnum.default('VEG'),
      basePrice: priceSchema,
      taxRate: taxRateSchema.default(0),
      hsnSacCode: z.string().trim().max(20).optional().nullable(),
      isAvailable: z.boolean().default(true),
      isActive: z.boolean().default(true),
      sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
      variants: z.array(inlineVariantSchema).max(30).optional(),
    })
    .strict(),
};

export const updateProductSchema = {
  params: productIdParamSchema.params,
  body: z
    .object({
      categoryId: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(150).optional(),
      description: z.string().trim().max(2000).nullable().optional(),
      imageUrl: imageUrlSchema.nullable().optional(),
      sku: z.string().trim().max(60).nullable().optional(),
      foodType: foodTypeEnum.optional(),
      basePrice: priceSchema.optional(),
      taxRate: taxRateSchema.optional(),
      hsnSacCode: z.string().trim().max(20).nullable().optional(),
      isAvailable: z.boolean().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

export const createVariantSchema = {
  params: productIdParamSchema.params,
  body: inlineVariantSchema,
};

export const updateVariantSchema = {
  params: variantParamsSchema.params,
  body: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      price: priceSchema.optional(),
      isDefault: z.boolean().optional(),
      isAvailable: z.boolean().optional(),
      sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

export const addonIdParamSchema = {
  params: z.object({
    addonId: z.string().uuid('Invalid addon ID'),
  }),
};

export const listAddonsSchema = {
  query: z.object({
    productId: z.string().uuid().optional(),
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  }),
};

export const createAddonSchema = {
  body: z
    .object({
      productId: z.string().uuid().optional().nullable(),
      name: z.string().trim().min(1, 'Addon name is required').max(100),
      price: priceSchema,
      foodType: foodTypeEnum.default('VEG'),
      isAvailable: z.boolean().default(true),
      isActive: z.boolean().default(true),
    })
    .strict(),
};

export const updateAddonSchema = {
  params: addonIdParamSchema.params,
  body: z
    .object({
      productId: z.string().uuid().nullable().optional(),
      name: z.string().trim().min(1).max(100).optional(),
      price: priceSchema.optional(),
      foodType: foodTypeEnum.optional(),
      isAvailable: z.boolean().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

