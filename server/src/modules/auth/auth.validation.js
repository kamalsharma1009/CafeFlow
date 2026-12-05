import { z } from 'zod';

export const registerCafeSchema = {
  body: z
    .object({
      cafeName: z.string().trim().min(2, 'Cafe name must be at least 2 characters').max(150),
      businessCategory: z.enum(['CAFE', 'RESTAURANT', 'CLOUD_KITCHEN', 'BAKERY']).default('CAFE'),
      operatingStructure: z
        .enum(['SINGLE_LOCATION', 'MULTI_BRANCH', 'CHAIN'])
        .default('SINGLE_LOCATION'),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
        .optional()
        .nullable(),
      taxMode: z.enum(['NO_GST', 'GST_REGULAR', 'GST_COMPOSITION']).default('NO_GST'),
      mainBranchName: z.string().trim().min(2).max(150).default('Main Branch'),
      branchPhone: z.string().trim().min(7).max(20).optional().nullable(),
      address: z.string().trim().max(500).optional().nullable(),
      city: z.string().trim().max(100).optional().nullable(),
      state: z.string().trim().max(100).optional().nullable(),
      pincode: z.string().trim().max(10).optional().nullable(),
      ownerName: z.string().trim().min(2, 'Owner name must be at least 2 characters').max(120),
      email: z.string().trim().toLowerCase().email('Valid email is required').max(255),
      phone: z.string().trim().min(7).max(20).optional().nullable(),
      password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(128, 'Password must not exceed 128 characters'),
    })
    .strict(),
};

export const loginSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email('Valid email is required'),
      password: z.string().min(1, 'Password is required'),
    })
    .strict(),
};
