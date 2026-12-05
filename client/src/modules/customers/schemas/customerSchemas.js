import { z } from 'zod';
import { GSTIN_REGEX } from '../../onboarding/schemas/onboardingSchemas.js';

export const customerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name must not exceed 120 characters'),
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
  notes: z.string().trim().max(1000, 'Notes must not exceed 1000 characters').optional().or(z.literal('')),
});
