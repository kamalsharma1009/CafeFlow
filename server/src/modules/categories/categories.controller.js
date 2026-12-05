import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as categoriesService from './categories.service.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoriesService.listCategories(
    req.auth.cafeId,
    req.validated.query
  );
  return sendSuccess(res, { categories }, 'Categories retrieved.');
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoriesService.getCategoryById(
    req.auth.cafeId,
    req.validated.params.categoryId
  );
  return sendSuccess(res, { category }, 'Category retrieved.');
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.createCategory(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { category }, 'Category created.', 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.updateCategory(
    req.auth.cafeId,
    req.validated.params.categoryId,
    req.validated.body
  );
  return sendSuccess(res, { category }, 'Category updated.');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const result = await categoriesService.deleteCategory(
    req.auth.cafeId,
    req.validated.params.categoryId
  );
  return sendSuccess(res, result, 'Category deleted.');
});

