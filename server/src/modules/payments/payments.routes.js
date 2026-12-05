import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as paymentsController from './payments.controller.js';
import {
  createPaymentSchema,
  createRefundSchema,
  webhookParamsSchema,
} from './payments.validation.js';

const router = Router();

// Public webhook endpoint verified via HMAC signature
router.post('/webhooks/:provider', validate(webhookParamsSchema), paymentsController.handleWebhook);

router.use(authenticate, tenantContext);

router.post('/', validate(createPaymentSchema), paymentsController.createPayment);
router.post('/refunds', validate(createRefundSchema), paymentsController.createRefund);

export default router;

