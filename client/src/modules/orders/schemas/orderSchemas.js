import { z } from 'zod';

export const paymentSchema = z.object({
  method: z.enum(['CASH', 'UPI', 'CARD', 'ONLINE']),
  provider: z.enum(['CASH', 'UPI', 'CARD', 'RAZORPAY', 'CASHFREE']).optional().or(z.literal('')),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .positive('Amount must be greater than 0')
    .max(10000000, 'Amount exceeds limit'),
  providerPaymentId: z.string().trim().max(120).optional().or(z.literal('')),
});

export const refundSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid refund amount' })
    .positive('Refund amount must be greater than 0')
    .max(10000000, 'Amount exceeds limit'),
  reason: z
    .string()
    .trim()
    .min(2, 'Refund reason must be at least 2 characters')
    .max(300, 'Reason must not exceed 300 characters'),
});
