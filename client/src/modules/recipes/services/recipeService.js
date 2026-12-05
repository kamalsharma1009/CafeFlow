import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateRecipePayload(values) {
  const notes = emptyToUndefined(values.notes);
  return {
    productId: values.productId,
    ...(values.variantId ? { variantId: values.variantId } : {}),
    ...(notes ? { notes } : {}),
    isActive: Boolean(values.isActive ?? true),
    items: (values.items || []).map((item) => ({
      ingredientId: item.ingredientId,
      quantity: Number(item.quantity),
    })),
  };
}

export function buildUpdateRecipePayload(values) {
  return {
    notes: emptyToNull(values.notes),
    isActive: Boolean(values.isActive ?? true),
    items: (values.items || []).map((item) => ({
      ingredientId: item.ingredientId,
      quantity: Number(item.quantity),
    })),
  };
}

export async function listRecipesRequest({ productId, includeInactive = false } = {}) {
  const params = {
    includeInactive: includeInactive ? 'true' : 'false',
    ...(productId ? { productId } : {}),
  };
  const response = await axiosClient.get('/recipes', { params });
  return response.data.data.recipes || [];
}

export async function createRecipeRequest(payload) {
  const response = await axiosClient.post('/recipes', payload);
  return response.data.data.recipe;
}

export async function updateRecipeRequest({ recipeId, payload }) {
  const response = await axiosClient.patch(`/recipes/${recipeId}`, payload);
  return response.data.data.recipe;
}
