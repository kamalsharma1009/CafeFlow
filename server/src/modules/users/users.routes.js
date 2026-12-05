import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as usersController from './users.controller.js';
import {
  createEmployeeSchema,
  markAttendanceSchema,
  updateUserStatusSchema,
} from './users.validation.js';

const router = Router();
router.use(authenticate, tenantContext);

router.get('/employees', requirePermission('employees', 'VIEW'), usersController.listEmployees);
router.post(
  '/employees',
  requirePermission('employees', 'CREATE'),
  validate(createEmployeeSchema),
  usersController.createEmployee
);
router.patch(
  '/:userId/status',
  requirePermission('employees', 'EDIT'),
  validate(updateUserStatusSchema),
  usersController.updateUserStatus
);
router.post(
  '/attendance',
  requirePermission('employees', 'EDIT'),
  validate(markAttendanceSchema),
  usersController.markAttendance
);

export default router;

