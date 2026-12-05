import { z } from 'zod';

export const dashboardSummarySchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
      .optional(),
  }),
};

