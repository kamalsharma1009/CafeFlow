import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as suppliersController from './suppliers.controller.js';
import { createSupplierSchema, updateSupplierSchema } from './suppliers.validation.js';

const router = Router();
router.use(authenticate, tenantContext);

router.get('/', requirePermission('inventory', 'VIEW'), suppliersController.listSuppliers);
router.post(
  '/',
  requirePermission('inventory', 'CREATE'),
  validate(createSupplierSchema),
  suppliersController.createSupplier
);
router.patch(
  '/:supplierId',
  requirePermission('inventory', 'EDIT'),
  validate(updateSupplierSchema),
  suppliersController.updateSupplier
);

export default router;

