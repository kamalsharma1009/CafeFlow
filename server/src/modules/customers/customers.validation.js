import { z } from 'zod';

const consentItemSchema = z
  .object({
    channel: z.enum(['SMS', 'WHATSAPP', 'EMAIL']),
    purpose: z.enum(['MARKETING', 'RECEIPTS', 'LOYALTY']),
    granted: z.boolean(),
    source: z.string().trim().max(60).optional().nullable(),
  })
  .strict();

export const customerIdParamSchema = {
  params: z.object({
    customerId: z.string().uuid('Invalid customer ID'),
  }),
};

export const listCustomersSchema = {
  query: z.object({
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

export const createCustomerSchema = {
  body: z
    .object({
      fullName: z.string().trim().min(2, 'Full name is required').max(120),
      phone: z.string().trim().min(7).max(20).optional().nullable(),
      email: z.string().trim().toLowerCase().email().max(255).optional().nullable(),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .optional()
        .nullable(),
      notes: z.string().trim().max(1000).optional().nullable(),
      consents: z.array(consentItemSchema).max(9).optional(),
    })
    .strict(),
};

export const updateCustomerSchema = {
  params: customerIdParamSchema.params,
  body: z
    .object({
      fullName: z.string().trim().min(2).max(120).optional(),
      phone: z.string().trim().min(7).max(20).nullable().optional(),
      email: z.string().trim().toLowerCase().email().max(255).nullable().optional(),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .nullable()
        .optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

export const upsertConsentsSchema = {
  params: customerIdParamSchema.params,
  body: z
    .object({
      consents: z.array(consentItemSchema).min(1).max(9),
    })
    .strict(),
};

