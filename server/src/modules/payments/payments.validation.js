import { z } from 'zod';

export const createPaymentSchema = {
  body: z
    .object({
      orderId: z.string().uuid('Valid orderId is required'),
      method: z.enum(['CASH', 'UPI', 'CARD', 'ONLINE']),
      provider: z.enum(['CASH', 'UPI', 'CARD', 'RAZORPAY', 'CASHFREE']).optional(),
      amount: z.coerce.number().positive('Payment amount must be greater than 0').max(10000000),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
      providerPaymentId: z.string().trim().max(120).optional(),
    })
    .strict(),
};

export const createRefundSchema = {
  body: z
    .object({
      paymentId: z.string().uuid('Valid paymentId is required'),
      amount: z.coerce.number().positive('Refund amount must be greater than 0').max(10000000),
      reason: z.string().trim().min(2).max(300),
    })
    .strict(),
};

export const webhookParamsSchema = {
  params: z.object({
    provider: z.enum(['razorpay', 'cashfree']),
  }),
};

