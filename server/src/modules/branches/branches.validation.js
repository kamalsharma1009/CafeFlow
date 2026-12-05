import { z } from 'zod';

export const branchIdParamSchema = {
  params: z.object({
    branchId: z.string().uuid('Invalid branch ID'),
  }),
};

export const createBranchSchema = {
  body: z
    .object({
      name: z.string().trim().min(2, 'Branch name must be at least 2 characters').max(150),
      code: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9_-]{2,30}$/, 'Branch code must be 2-30 alphanumeric, _ or - characters'),
      phone: z.string().trim().min(7).max(20).optional().nullable(),
      address: z.string().trim().max(500).optional().nullable(),
      city: z.string().trim().max(100).optional().nullable(),
      state: z.string().trim().max(100).optional().nullable(),
      pincode: z.string().trim().max(10).optional().nullable(),
    })
    .strict(),
};

export const updateBranchSchema = {
  params: branchIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      phone: z.string().trim().min(7).max(20).nullable().optional(),
      address: z.string().trim().max(500).nullable().optional(),
      city: z.string().trim().max(100).nullable().optional(),
      state: z.string().trim().max(100).nullable().optional(),
      pincode: z.string().trim().max(10).nullable().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};
