import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as paymentsService from './payments.service.js';

export const createPayment = asyncHandler(async (req, res) => {
  const { payment, isIdempotentReplay } = await paymentsService.createPayment({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    input: req.validated.body,
  });

  return sendSuccess(
    res,
    { payment },
    isIdempotentReplay ? 'Existing payment returned (idempotent).' : 'Payment recorded.',
    isIdempotentReplay ? 200 : 201
  );
});

export const createRefund = asyncHandler(async (req, res) => {
  const refund = await paymentsService.createRefund({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    input: req.validated.body,
  });

  return sendSuccess(res, { refund }, 'Refund processed.', 201);
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const result = await paymentsService.handleProviderWebhook({
    providerParam: req.validated.params.provider,
    rawBody: req.rawBody,
    headers: req.headers,
    body: req.body,
  });

  return sendSuccess(res, result, 'Webhook processed.');
});

