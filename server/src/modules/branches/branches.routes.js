import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as branchesController from './branches.controller.js';
import {
  branchIdParamSchema,
  createBranchSchema,
  updateBranchSchema,
} from './branches.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', branchesController.listBranches);
router.post('/', requireOwner, validate(createBranchSchema), branchesController.createBranch);
router.get('/:branchId', validate(branchIdParamSchema), branchesController.getBranchById);
router.patch(
  '/:branchId',
  requireOwner,
  validate(updateBranchSchema),
  branchesController.updateBranch
);

export default router;
