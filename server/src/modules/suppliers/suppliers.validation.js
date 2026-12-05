import { z } from 'zod';

export const supplierIdParamSchema = {
  params: z.object({ supplierId: z.string().uuid('Invalid supplier ID') }),
};

export const createSupplierSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(150),
      contactName: z.string().trim().max(120).optional().nullable(),
      phone: z.string().trim().min(7).max(20).optional().nullable(),
      email: z.string().trim().toLowerCase().email().max(255).optional().nullable(),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .optional()
        .nullable(),
      address: z.string().trim().max(500).optional().nullable(),
    })
    .strict(),
};

export const updateSupplierSchema = {
  params: supplierIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      contactName: z.string().trim().max(120).nullable().optional(),
      phone: z.string().trim().min(7).max(20).nullable().optional(),
      email: z.string().trim().toLowerCase().email().max(255).nullable().optional(),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .nullable()
        .optional(),
      address: z.string().trim().max(500).nullable().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required.' }),
};

