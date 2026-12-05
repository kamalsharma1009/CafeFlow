import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as financeController from './finance.controller.js';
import { createExpenseSchema, listExpensesSchema } from './finance.validation.js';

const router = Router();
router.use(authenticate, tenantContext);

router.get(
  '/expenses',
  requirePermission('finance', 'VIEW'),
  validate(listExpensesSchema),
  financeController.listExpenses
);
router.post(
  '/expenses',
  requirePermission('finance', 'CREATE'),
  validate(createExpenseSchema),
  financeController.createExpense
);

export default router;

