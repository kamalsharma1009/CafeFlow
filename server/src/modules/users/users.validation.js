import { z } from 'zod';

export const userIdParamSchema = {
  params: z.object({ userId: z.string().uuid('Invalid user ID') }),
};

export const employeeIdParamSchema = {
  params: z.object({ employeeId: z.string().uuid('Invalid employee ID') }),
};

export const createEmployeeSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional().nullable(),
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(7).max(20).optional().nullable(),
      email: z.string().trim().toLowerCase().email().max(255).optional().nullable(),
      designation: z.string().trim().min(2).max(80),
      salary: z.coerce.number().min(0).max(10000000).optional().nullable(),
      joinedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
      createLogin: z.boolean().default(false),
      password: z.string().min(8).max(128).optional(),
      roleIds: z.array(z.string().uuid()).max(10).default([]),
    })
    .strict()
    .refine((data) => !data.createLogin || (Boolean(data.email) && Boolean(data.password)), {
      message: 'email and password are required when createLogin is true.',
    }),
};

export const updateUserStatusSchema = {
  params: userIdParamSchema.params,
  body: z
    .object({
      isActive: z.boolean().optional(),
      isOwner: z.boolean().optional(),
      branchId: z.string().uuid().nullable().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required.' }),
};

export const markAttendanceSchema = {
  body: z
    .object({
      employeeId: z.string().uuid(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
      status: z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE']).default('PRESENT'),
      notes: z.string().trim().max(300).optional().nullable(),
    })
    .strict(),
};

