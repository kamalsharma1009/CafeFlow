import { z } from 'zod';

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const optionalTrimmedText = (maxLen, label) =>
  z
    .string()
    .trim()
    .max(maxLen, `${label} must not exceed ${maxLen} characters`)
    .optional()
    .or(z.literal(''));

const optionalPhone = (label) =>
  z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (val.length >= 7 && val.length <= 20),
      `${label} must be between 7 and 20 characters`
    )
    .optional()
    .or(z.literal(''));

export const registerCafeFormSchema = z
  .object({
    // Step 1: Business Information
    cafeName: z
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

    // Step 2: Main Branch Information
    mainBranchName: z
      .string()
      .trim()
      .min(2, 'Main branch name must be at least 2 characters')
      .max(150, 'Main branch name must not exceed 150 characters'),
    branchPhone: optionalPhone('Branch phone'),
    address: optionalTrimmedText(500, 'Address'),
    city: optionalTrimmedText(100, 'City'),
    state: optionalTrimmedText(100, 'State'),
    pincode: optionalTrimmedText(10, 'Pincode'),

    // Step 3: Owner Information
    ownerName: z
      .string()
      .trim()
      .min(2, 'Owner name must be at least 2 characters')
      .max(120, 'Owner name must not exceed 120 characters'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Email is required')
      .email('Valid email is required')
      .max(255, 'Email must not exceed 255 characters'),
    phone: optionalPhone('Phone'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

/**
 * Field names validated before advancing each onboarding step.
 */
export const ONBOARDING_STEP_FIELDS = [
  ['cafeName', 'businessCategory', 'operatingStructure', 'gstin', 'taxMode'],
  ['mainBranchName', 'branchPhone', 'address', 'city', 'state', 'pincode'],
  ['ownerName', 'email', 'phone', 'password', 'confirmPassword'],
  [],
];

export const ONBOARDING_STEPS = [
  { id: 'business', title: 'Business' },
  { id: 'branch', title: 'Main Branch' },
  { id: 'owner', title: 'Owner Account' },
  { id: 'review', title: 'Review & Submit' },
];
