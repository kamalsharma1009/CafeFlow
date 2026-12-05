import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as reportsController from './reports.controller.js';
import { salesReportSchema, topProductsReportSchema } from './reports.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/sales', validate(salesReportSchema), reportsController.getSalesReport);
router.get(
  '/top-products',
  validate(topProductsReportSchema),
  reportsController.getTopProductsReport
);

export default router;

