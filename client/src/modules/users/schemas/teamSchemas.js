import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Role name must be at least 2 characters')
    .max(80, 'Role name must not exceed 80 characters'),
  description: z.string().trim().max(255).optional().or(z.literal('')),
});

export const createEmployeeSchema = z
  .object({
    branchId: z.string().optional().or(z.literal('')),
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
    designation: z
      .string()
      .trim()
      .min(2, 'Designation must be at least 2 characters')
      .max(80, 'Designation must not exceed 80 characters'),
    salary: z
      .union([z.coerce.number().min(0).max(10000000), z.literal('')])
      .optional(),
    joinedAt: z
      .string()
      .refine((val) => val === '' || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Date must be YYYY-MM-DD')
      .optional()
      .or(z.literal('')),
    createLogin: z.boolean().default(false),
    password: z.string().optional().or(z.literal('')),
    roleIds: z.array(z.string()).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.createLogin) {
      if (!data.email || !z.string().email().safeParse(data.email.trim()).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['email'],
          message: 'Valid email is required when creating a login account',
        });
      }
      if (!data.password || data.password.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'Password must be at least 8 characters',
        });
      }
    }
  });

export const attendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  status: z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE']),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});
