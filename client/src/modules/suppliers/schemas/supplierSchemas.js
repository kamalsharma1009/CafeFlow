import { z } from 'zod';
import { GSTIN_REGEX } from '../../onboarding/schemas/onboardingSchemas.js';

export const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Supplier name must be at least 2 characters')
    .max(150, 'Supplier name must not exceed 150 characters'),
  contactName: z.string().trim().max(120).optional().or(z.literal('')),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (val.length >= 7 && val.length <= 20),
      'Phone must be between 7 and 20 characters'
    )
    .optional()
    .or(z.literal('')),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Valid email is required'
    )
    .optional()
    .or(z.literal('')),
  gstin: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => val === '' || GSTIN_REGEX.test(val), 'Invalid GSTIN format (15 characters)')
    .optional()
    .or(z.literal('')),
  address: z.string().trim().max(500).optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export const purchaseOrderSchema = z.object({
  supplierId: z.string().uuid('Select a supplier'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        ingredientId: z.string().uuid('Select an ingredient'),
        orderedQty: z.coerce
          .number({ invalid_type_error: 'Enter quantity' })
          .positive('Quantity must be greater than 0')
          .max(1000000),
        unitCost: z.coerce
          .number({ invalid_type_error: 'Enter unit cost' })
          .min(0, 'Unit cost cannot be negative')
          .max(1000000),
      })
    )
    .min(1, 'At least one item is required')
    .max(100),
});
