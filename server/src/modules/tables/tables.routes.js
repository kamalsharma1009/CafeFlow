import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as tablesController from './tables.controller.js';
import {
  createTableSchema,
  listTablesSchema,
  tableIdParamSchema,
  updateTableSchema,
} from './tables.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listTablesSchema), tablesController.listTables);
router.post('/', validate(createTableSchema), tablesController.createTable);
router.get('/:tableId', validate(tableIdParamSchema), tablesController.getTableById);
router.patch('/:tableId', validate(updateTableSchema), tablesController.updateTable);
router.delete('/:tableId', validate(tableIdParamSchema), tablesController.deactivateTable);

export default router;

