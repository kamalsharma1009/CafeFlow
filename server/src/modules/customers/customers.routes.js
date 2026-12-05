import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as customersController from './customers.controller.js';
import {
  createCustomerSchema,
  customerIdParamSchema,
  listCustomersSchema,
  updateCustomerSchema,
  upsertConsentsSchema,
} from './customers.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listCustomersSchema), customersController.listCustomers);
router.post('/', validate(createCustomerSchema), customersController.createCustomer);
router.get('/:customerId', validate(customerIdParamSchema), customersController.getCustomerById);
router.patch('/:customerId', validate(updateCustomerSchema), customersController.updateCustomer);
router.put(
  '/:customerId/consents',
  validate(upsertConsentsSchema),
  customersController.upsertConsents
);

export default router;

