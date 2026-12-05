import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as inventoryController from './inventory.controller.js';
import {
  createAdjustmentSchema,
  createIngredientSchema,
  createWastageSchema,
  listIngredientsSchema,
  listMovementsSchema,
} from './inventory.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/ingredients', validate(listIngredientsSchema), inventoryController.listIngredients);
router.post('/ingredients', validate(createIngredientSchema), inventoryController.createIngredient);
router.post(
  '/adjustments',
  validate(createAdjustmentSchema),
  inventoryController.createStockAdjustment
);
router.post('/wastage', validate(createWastageSchema), inventoryController.recordWastage);
router.get('/movements', validate(listMovementsSchema), inventoryController.listStockMovements);

export default router;

