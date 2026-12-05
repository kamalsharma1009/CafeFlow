import { z } from 'zod';

export const tableSchema = z.object({
  tableNumber: z
    .string()
    .trim()
    .min(1, 'Table number is required')
    .max(40, 'Table number must not exceed 40 characters'),
  capacity: z.coerce
    .number({ invalid_type_error: 'Capacity must be a number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(50, 'Capacity cannot exceed 50')
    .default(4),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']).default('AVAILABLE'),
  isActive: z.boolean().default(true),
});

export const createQrSchema = z
  .object({
    type: z.enum(['TABLE', 'GENERAL']).default('TABLE'),
    tableId: z.string().optional().or(z.literal('')),
    label: z
      .string()
      .trim()
      .max(100, 'Label must not exceed 100 characters')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'TABLE' && !data.tableId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tableId'],
        message: 'Select a dining table for a Table QR code',
      });
    }
  });
