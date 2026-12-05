import { z } from 'zod';

export const tableIdParamSchema = {
  params: z.object({
    tableId: z.string().uuid('Invalid table ID'),
  }),
};

export const listTablesSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    includeInactive: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  }),
};

export const createTableSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      tableNumber: z.string().trim().min(1, 'Table number is required').max(40),
      capacity: z.coerce.number().int().min(1).max(50).default(4),
      status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']).default('AVAILABLE'),
    })
    .strict(),
};

export const updateTableSchema = {
  params: tableIdParamSchema.params,
  body: z
    .object({
      tableNumber: z.string().trim().min(1).max(40).optional(),
      capacity: z.coerce.number().int().min(1).max(50).optional(),
      status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']).optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update.',
    }),
};

