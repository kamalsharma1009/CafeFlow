import { z } from 'zod';

const foodTypeEnum = z.enum(['VEG', 'NON_VEG', 'EGG', 'VEGAN']);

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required')
    .max(100, 'Category name must not exceed 100 characters'),
  description: z
    .string()
    .trim()
    .max(300, 'Description must not exceed 300 characters')
    .optional()
    .or(z.literal('')),
  sortOrder: z.coerce
    .number()
    .int('Sort order must be a whole number')
    .min(0, 'Sort order cannot be negative')
    .max(10000, 'Sort order cannot exceed 10000')
    .default(0),
  isActive: z.boolean().default(true),
});

export const variantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Variant name is required')
    .max(80, 'Variant name must not exceed 80 characters'),
  price: z.coerce
    .number({ invalid_type_error: 'Price must be a valid number' })
    .min(0, 'Price cannot be negative')
    .max(1000000, 'Price cannot exceed 1,000,000'),
  isDefault: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const productSchema = z
  .object({
    categoryId: z.string().uuid('Please select a category'),
    name: z
      .string()
      .trim()
      .min(1, 'Product name is required')
      .max(150, 'Product name must not exceed 150 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must not exceed 2000 characters')
      .optional()
      .or(z.literal('')),
    imageUrl: z
      .string()
      .trim()
      .max(2048, 'Image URL must not exceed 2048 characters')
      .refine(
        (val) => val === '' || /^https?:\/\/.+/i.test(val),
        'Image URL must start with http:// or https://'
      )
      .optional()
      .or(z.literal('')),
    sku: z
      .string()
      .trim()
      .max(60, 'SKU must not exceed 60 characters')
      .optional()
      .or(z.literal('')),
    foodType: foodTypeEnum.default('VEG'),
    basePrice: z.coerce
      .number({ invalid_type_error: 'Base price must be a valid number' })
      .min(0, 'Base price cannot be negative')
      .max(1000000, 'Base price cannot exceed 1,000,000'),
    taxRate: z.coerce
      .number({ invalid_type_error: 'Tax rate must be a valid number' })
      .min(0, 'Tax rate cannot be negative')
      .max(100, 'Tax rate cannot exceed 100%')
      .default(0),
    hsnSacCode: z
      .string()
      .trim()
      .max(20, 'HSN/SAC code must not exceed 20 characters')
      .optional()
      .or(z.literal('')),
    isAvailable: z.boolean().default(true),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
    variants: z.array(variantSchema).max(30, 'Maximum 30 variants allowed').optional().default([]),
  })
  .superRefine((data, ctx) => {
    const names = new Set();
    let defaultCount = 0;

    data.variants.forEach((variant, idx) => {
      const normalized = variant.name.trim().toLowerCase();
      if (names.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['variants', idx, 'name'],
          message: `Duplicate variant name "${variant.name}"`,
        });
      }
      names.add(normalized);
      if (variant.isDefault) {
        defaultCount += 1;
        if (defaultCount > 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['variants', idx, 'isDefault'],
            message: 'Only one variant can be marked as default',
          });
        }
      }
    });
  });

export const addonSchema = z.object({
  productId: z.string().optional().or(z.literal('')),
  name: z
    .string()
    .trim()
    .min(1, 'Add-on name is required')
    .max(100, 'Add-on name must not exceed 100 characters'),
  price: z.coerce
    .number({ invalid_type_error: 'Price must be a valid number' })
    .min(0, 'Price cannot be negative')
    .max(1000000, 'Price cannot exceed 1,000,000'),
  foodType: foodTypeEnum.default('VEG'),
  isAvailable: z.boolean().default(true),
  isActive: z.boolean().default(true),
});
