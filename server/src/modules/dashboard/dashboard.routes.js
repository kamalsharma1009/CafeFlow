import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as dashboardController from './dashboard.controller.js';
import { dashboardSummarySchema } from './dashboard.validation.js';

const router = Router();

router.use(authenticate, tenantContext);
router.get('/summary', validate(dashboardSummarySchema), dashboardController.getSummary);

export default router;

