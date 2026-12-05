import { z } from 'zod';

export const invoiceIdParamSchema = {
  params: z.object({
    invoiceId: z.string().uuid('Invalid invoice ID'),
  }),
};

export const listInvoicesSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

export const createInvoiceSchema = {
  body: z
    .object({
      orderId: z.string().uuid('Valid orderId is required'),
      buyerGstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .optional()
        .nullable(),
    })
    .strict(),
};

