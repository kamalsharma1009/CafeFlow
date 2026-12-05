import { z } from 'zod';
import { GSTIN_REGEX } from '../../onboarding/schemas/onboardingSchemas.js';

export const createInvoiceFormSchema = z.object({
  orderId: z.string().uuid('Valid order ID is required'),
  buyerGstin: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => val === '' || GSTIN_REGEX.test(val), 'Invalid GSTIN format (15 characters)')
    .optional()
    .or(z.literal('')),
});
