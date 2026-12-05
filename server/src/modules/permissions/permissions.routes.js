import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as permissionsController from './permissions.controller.js';
import { assignUserRolesSchema, createRoleSchema } from './permissions.validation.js';

const router = Router();
router.use(authenticate, tenantContext);

router.get('/roles', permissionsController.listRoles);
router.post('/roles', requireOwner, validate(createRoleSchema), permissionsController.createRole);
router.put(
  '/users/:userId/roles',
  requireOwner,
  validate(assignUserRolesSchema),
  permissionsController.assignUserRoles
);

export default router;

