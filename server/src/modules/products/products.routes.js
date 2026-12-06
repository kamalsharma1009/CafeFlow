import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/appError.js';
import * as productsController from './products.controller.js';
import {
  addonIdParamSchema,
  createAddonSchema,
  createProductSchema,
  createVariantSchema,
  listAddonsSchema,
  listProductsSchema,
  productIdParamSchema,
  updateAddonSchema,
  updateProductSchema,
  updateVariantSchema,
  variantParamsSchema,
} from './products.validation.js';

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function handleImageUpload(req, res, next) {
  imageUpload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError('Image file must be 5 MB or smaller.', 400));
    }
    return next(new AppError(err.message || 'Invalid image upload.', 400));
  });
}

export const productsRouter = Router();
productsRouter.use(authenticate, tenantContext);

productsRouter.get('/', validate(listProductsSchema), productsController.listProducts);
productsRouter.post('/', requireOwner, validate(createProductSchema), productsController.createProduct);
productsRouter.post(
  '/upload-image',
  requireOwner,
  handleImageUpload,
  productsController.uploadProductImage
);
productsRouter.get('/:productId', validate(productIdParamSchema), productsController.getProductById);
productsRouter.patch(
  '/:productId',
  requireOwner,
  validate(updateProductSchema),
  productsController.updateProduct
);
productsRouter.delete(
  '/:productId',
  requireOwner,
  validate(productIdParamSchema),
  productsController.deactivateProduct
);

productsRouter.post(
  '/:productId/variants',
  requireOwner,
  validate(createVariantSchema),
  productsController.addVariant
);
productsRouter.patch(
  '/:productId/variants/:variantId',
  requireOwner,
  validate(updateVariantSchema),
  productsController.updateVariant
);
productsRouter.delete(
  '/:productId/variants/:variantId',
  requireOwner,
  validate(variantParamsSchema),
  productsController.deleteVariant
);

export const addonsRouter = Router();
addonsRouter.use(authenticate, tenantContext);

addonsRouter.get('/', validate(listAddonsSchema), productsController.listAddons);
addonsRouter.post('/', requireOwner, validate(createAddonSchema), productsController.createAddon);
addonsRouter.patch(
  '/:addonId',
  requireOwner,
  validate(updateAddonSchema),
  productsController.updateAddon
);
addonsRouter.delete(
  '/:addonId',
  requireOwner,
  validate(addonIdParamSchema),
  productsController.deactivateAddon
);

export const menuRouter = Router();
menuRouter.use(authenticate, tenantContext);
menuRouter.get('/', productsController.getActiveMenu);

