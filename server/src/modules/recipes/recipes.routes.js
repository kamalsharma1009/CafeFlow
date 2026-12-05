import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as recipesController from './recipes.controller.js';
import {
  createRecipeSchema,
  listRecipesSchema,
  recipeIdParamSchema,
  updateRecipeSchema,
} from './recipes.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listRecipesSchema), recipesController.listRecipes);
router.post('/', requireOwner, validate(createRecipeSchema), recipesController.createRecipe);
router.get('/:recipeId', validate(recipeIdParamSchema), recipesController.getRecipeById);
router.patch('/:recipeId', requireOwner, validate(updateRecipeSchema), recipesController.updateRecipe);

export default router;

