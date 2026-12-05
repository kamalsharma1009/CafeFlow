import { z } from 'zod';

export const roleIdParamSchema = {
  params: z.object({ roleId: z.string().uuid('Invalid role ID') }),
};

export const createRoleSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(80),
      description: z.string().trim().max(255).optional().nullable(),
      permissions: z
        .array(
          z
            .object({
              resource: z.string().trim().min(2).max(60),
              action: z.enum(['VIEW', 'CREATE', 'EDIT', 'DELETE', 'APPROVE']),
            })
            .strict()
        )
        .max(100)
        .default([]),
    })
    .strict(),
};

export const assignUserRolesSchema = {
  params: z.object({ userId: z.string().uuid('Invalid user ID') }),
  body: z
    .object({
      roleIds: z.array(z.string().uuid()).max(20),
    })
    .strict(),
};

