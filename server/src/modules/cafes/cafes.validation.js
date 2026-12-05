import { z } from 'zod';

export const updateCurrentCafeSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      businessCategory: z.enum(['CAFE', 'RESTAURANT', 'CLOUD_KITCHEN', 'BAKERY']).optional(),
      operatingStructure: z.enum(['SINGLE_LOCATION', 'MULTI_BRANCH', 'CHAIN']).optional(),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .nullable()
        .optional(),
      taxMode: z.enum(['NO_GST', 'GST_REGULAR', 'GST_COMPOSITION']).optional(),
      timezone: z.string().trim().min(2).max(50).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};
