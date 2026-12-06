import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/appError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as storageService from '../../services/storage.service.js';
import * as productsService from './products.service.js';

export const listProducts = asyncHandler(async (req, res) => {
  const data = await productsService.listProducts(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Products retrieved.');
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await productsService.getProductById(
    req.auth.cafeId,
    req.validated.params.productId
  );
  return sendSuccess(res, { product }, 'Product retrieved.');
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productsService.createProduct(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { product }, 'Product created.', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productsService.updateProduct(
    req.auth.cafeId,
    req.validated.params.productId,
    req.validated.body
  );
  return sendSuccess(res, { product }, 'Product updated.');
});

export const deactivateProduct = asyncHandler(async (req, res) => {
  const product = await productsService.deactivateProduct(
    req.auth.cafeId,
    req.validated.params.productId
  );
  return sendSuccess(res, { product }, 'Product deactivated.');
});

export const addVariant = asyncHandler(async (req, res) => {
  const variant = await productsService.addVariant(
    req.auth.cafeId,
    req.validated.params.productId,
    req.validated.body
  );
  return sendSuccess(res, { variant }, 'Variant added.', 201);
});

export const updateVariant = asyncHandler(async (req, res) => {
  const variant = await productsService.updateVariant(
    req.auth.cafeId,
    req.validated.params.productId,
    req.validated.params.variantId,
    req.validated.body
  );
  return sendSuccess(res, { variant }, 'Variant updated.');
});

export const deleteVariant = asyncHandler(async (req, res) => {
  const result = await productsService.deleteVariant(
    req.auth.cafeId,
    req.validated.params.productId,
    req.validated.params.variantId
  );
  return sendSuccess(res, result, 'Variant deleted.');
});

export const listAddons = asyncHandler(async (req, res) => {
  const addons = await productsService.listAddons(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, { addons }, 'Add-ons retrieved.');
});

export const createAddon = asyncHandler(async (req, res) => {
  const addon = await productsService.createAddon(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { addon }, 'Add-on created.', 201);
});

export const updateAddon = asyncHandler(async (req, res) => {
  const addon = await productsService.updateAddon(
    req.auth.cafeId,
    req.validated.params.addonId,
    req.validated.body
  );
  return sendSuccess(res, { addon }, 'Add-on updated.');
});

export const deactivateAddon = asyncHandler(async (req, res) => {
  const addon = await productsService.deactivateAddon(
    req.auth.cafeId,
    req.validated.params.addonId
  );
  return sendSuccess(res, { addon }, 'Add-on deactivated.');
});

export const getActiveMenu = asyncHandler(async (req, res) => {
  const menu = await productsService.getActiveMenu(req.auth.cafeId);
  return sendSuccess(res, menu, 'Active menu retrieved.');
});

export const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400);
  }

  const uploaded = await storageService.uploadProductImage({
    cafeId: req.auth.cafeId,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  return sendSuccess(res, uploaded, 'Product image uploaded.', 201);
});

