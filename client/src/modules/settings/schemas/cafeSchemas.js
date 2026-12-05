import { z } from 'zod';
import { GSTIN_REGEX } from '../../onboarding/schemas/onboardingSchemas.js';

/**
 * Validation schema matching server/src/modules/cafes/cafes.validation.js.
 */
export const updateCafeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Cafe name must be at least 2 characters')
    .max(150, 'Cafe name must not exceed 150 characters'),
  businessCategory: z.enum(['CAFE', 'RESTAURANT', 'CLOUD_KITCHEN', 'BAKERY']),
  operatingStructure: z.enum(['SINGLE_LOCATION', 'MULTI_BRANCH', 'CHAIN']),
  gstin: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => val === '' || GSTIN_REGEX.test(val), 'Invalid GSTIN format (15 characters)')
    .optional()
    .or(z.literal('')),
  taxMode: z.enum(['NO_GST', 'GST_REGULAR', 'GST_COMPOSITION']),
  timezone: z
    .string()
    .trim()
    .min(2, 'Timezone is required')
    .max(50, 'Timezone must not exceed 50 characters'),
});
