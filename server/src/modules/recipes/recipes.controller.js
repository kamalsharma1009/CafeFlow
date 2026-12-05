import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as recipesService from './recipes.service.js';

export const listRecipes = asyncHandler(async (req, res) => {
  const recipes = await recipesService.listRecipes(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, { recipes }, 'Recipes retrieved.');
});

export const getRecipeById = asyncHandler(async (req, res) => {
  const recipe = await recipesService.getRecipeById(
    req.auth.cafeId,
    req.validated.params.recipeId
  );
  return sendSuccess(res, { recipe }, 'Recipe retrieved.');
});

export const createRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipesService.createRecipe(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { recipe }, 'Recipe created.', 201);
});

export const updateRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipesService.updateRecipe(
    req.auth.cafeId,
    req.validated.params.recipeId,
    req.validated.body
  );
  return sendSuccess(res, { recipe }, 'Recipe updated.');
});

