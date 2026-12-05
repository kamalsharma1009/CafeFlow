import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as inventoryService from './inventory.service.js';

export const listIngredients = asyncHandler(async (req, res) => {
  const ingredients = await inventoryService.listIngredients(
    req.auth.cafeId,
    req.validated.query
  );
  return sendSuccess(res, { ingredients }, 'Ingredients retrieved.');
});

export const createIngredient = asyncHandler(async (req, res) => {
  const ingredient = await inventoryService.createIngredient({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, { ingredient }, 'Ingredient created.', 201);
});

export const createStockAdjustment = asyncHandler(async (req, res) => {
  const result = await inventoryService.createStockAdjustment({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, result, 'Stock adjustment recorded.', 201);
});

export const recordWastage = asyncHandler(async (req, res) => {
  const result = await inventoryService.recordWastage({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, result, 'Wastage recorded.', 201);
});

export const listStockMovements = asyncHandler(async (req, res) => {
  const data = await inventoryService.listStockMovements(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Stock movements retrieved.');
});

