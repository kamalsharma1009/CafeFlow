import { z } from 'zod';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

export const salesReportSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    from: dateStr.optional(),
    to: dateStr.optional(),
  }),
};

export const topProductsReportSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    from: dateStr.optional(),
    to: dateStr.optional(),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};

