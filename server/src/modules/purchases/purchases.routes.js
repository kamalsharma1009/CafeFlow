import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as purchasesController from './purchases.controller.js';
import { createPurchaseOrderSchema, receiveGoodsSchema } from './purchases.validation.js';

const router = Router();
router.use(authenticate, tenantContext);

router.get('/', requirePermission('inventory', 'VIEW'), purchasesController.listPurchaseOrders);
router.post(
  '/',
  requirePermission('inventory', 'CREATE'),
  validate(createPurchaseOrderSchema),
  purchasesController.createPurchaseOrder
);
router.post(
  '/:poId/receive',
  requirePermission('inventory', 'APPROVE'),
  validate(receiveGoodsSchema),
  purchasesController.receiveGoods
);

export default router;

