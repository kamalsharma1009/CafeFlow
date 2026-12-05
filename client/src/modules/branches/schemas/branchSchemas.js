import { z } from 'zod';

const optionalBranchPhone = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || (val.length >= 7 && val.length <= 20),
    'Phone must be between 7 and 20 characters'
  )
  .optional()
  .or(z.literal(''));

const optionalBranchText = (maxLen, label) =>
  z
    .string()
    .trim()
    .max(maxLen, `${label} must not exceed ${maxLen} characters`)
    .optional()
    .or(z.literal(''));

/**
 * Validation schema matching server/src/modules/branches/branches.validation.js.
 */
export const createBranchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Branch name must be at least 2 characters')
    .max(150, 'Branch name must not exceed 150 characters'),
  code: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine(
      (val) => /^[A-Z0-9_-]{2,30}$/.test(val),
      'Branch code must be 2-30 alphanumeric, _ or - characters'
    ),
  phone: optionalBranchPhone,
  address: optionalBranchText(500, 'Address'),
  city: optionalBranchText(100, 'City'),
  state: optionalBranchText(100, 'State'),
  pincode: optionalBranchText(10, 'Pincode'),
});

export const updateBranchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Branch name must be at least 2 characters')
    .max(150, 'Branch name must not exceed 150 characters'),
  phone: optionalBranchPhone,
  address: optionalBranchText(500, 'Address'),
  city: optionalBranchText(100, 'City'),
  state: optionalBranchText(100, 'State'),
  pincode: optionalBranchText(10, 'Pincode'),
  isActive: z.boolean().default(true),
});
