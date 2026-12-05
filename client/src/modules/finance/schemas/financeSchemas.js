import { z } from 'zod';

export const expenseSchema = z.object({
  category: z.enum([
    'RENT',
    'UTILITIES',
    'SALARY',
    'INGREDIENTS',
    'MAINTENANCE',
    'MARKETING',
    'OTHER',
  ]),
  title: z
    .string()
    .trim()
    .min(2, 'Expense title must be at least 2 characters')
    .max(150, 'Title must not exceed 150 characters'),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .positive('Amount must be greater than 0')
    .max(100000000),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']).default('CASH'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});
