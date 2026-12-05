import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as ordersController from './orders.controller.js';
import {
  createOrderSchema,
  listOrdersSchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from './orders.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listOrdersSchema), ordersController.listOrders);
router.post('/', validate(createOrderSchema), ordersController.createOrder);
router.get('/:orderId', validate(orderIdParamSchema), ordersController.getOrderById);
router.patch('/:orderId/status', validate(updateOrderStatusSchema), ordersController.updateOrderStatus);

export default router;

