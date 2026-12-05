import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as kitchenController from './kitchen.controller.js';
import { kitchenReasonSchema, listKitchenOrdersSchema } from './kitchen.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/orders', validate(listKitchenOrdersSchema), kitchenController.listKitchenOrders);
router.patch('/orders/:orderId/accept', validate(kitchenReasonSchema), kitchenController.acceptOrder);
router.patch(
  '/orders/:orderId/start',
  validate(kitchenReasonSchema),
  kitchenController.startPreparingOrder
);
router.patch('/orders/:orderId/ready', validate(kitchenReasonSchema), kitchenController.markOrderReady);
router.patch(
  '/orders/:orderId/complete',
  validate(kitchenReasonSchema),
  kitchenController.completeOrder
);
router.patch('/orders/:orderId/reject', validate(kitchenReasonSchema), kitchenController.rejectOrder);

export default router;

