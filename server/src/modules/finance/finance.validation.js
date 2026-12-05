import { z } from 'zod';

export const listExpensesSchema = {
  query: z.object({
    branchId: z.string().uuid().optional(),
    category: z
      .enum(['RENT', 'UTILITIES', 'SALARY', 'INGREDIENTS', 'MAINTENANCE', 'MARKETING', 'OTHER'])
      .optional(),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
};

export const createExpenseSchema = {
  body: z
    .object({
      branchId: z.string().uuid().optional(),
      category: z.enum([
        'RENT',
        'UTILITIES',
        'SALARY',
        'INGREDIENTS',
        'MAINTENANCE',
        'MARKETING',
        'OTHER',
      ]),
      title: z.string().trim().min(2).max(150),
      amount: z.coerce.number().positive().max(100000000),
      expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expenseDate must be YYYY-MM-DD'),
      paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']).default('CASH'),
      notes: z.string().trim().max(1000).optional().nullable(),
    })
    .strict(),
};

