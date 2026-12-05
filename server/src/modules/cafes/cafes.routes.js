import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as cafesController from './cafes.controller.js';
import { updateCurrentCafeSchema } from './cafes.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/current', cafesController.getCurrentCafe);
router.patch('/current', requireOwner, validate(updateCurrentCafeSchema), cafesController.updateCurrentCafe);

export default router;
