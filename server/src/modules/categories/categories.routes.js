import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as categoriesController from './categories.controller.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  listCategoriesSchema,
  updateCategorySchema,
} from './categories.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listCategoriesSchema), categoriesController.listCategories);
router.post('/', requireOwner, validate(createCategorySchema), categoriesController.createCategory);
router.get('/:categoryId', validate(categoryIdParamSchema), categoriesController.getCategoryById);
router.patch(
  '/:categoryId',
  requireOwner,
  validate(updateCategorySchema),
  categoriesController.updateCategory
);
router.delete(
  '/:categoryId',
  requireOwner,
  validate(categoryIdParamSchema),
  categoriesController.deleteCategory
);

export default router;

