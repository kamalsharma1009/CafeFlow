import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateIngredientPayload(values) {
  const sku = emptyToUndefined(values.sku);
  return {
    ...(values.branchId ? { branchId: values.branchId } : {}),
    name: values.name.trim(),
    ...(sku ? { sku } : {}),
    unit: values.unit,
    openingStock: Number(values.openingStock ?? 0),
    reorderLevel: Number(values.reorderLevel ?? 0),
    costPerUnit: Number(values.costPerUnit ?? 0),
  };
}

export async function listIngredientsRequest({
  branchId,
  lowStockOnly = false,
  includeInactive = false,
} = {}) {
  const params = {
    lowStockOnly: lowStockOnly ? 'true' : 'false',
    includeInactive: includeInactive ? 'true' : 'false',
    ...(branchId ? { branchId } : {}),
  };
  const response = await axiosClient.get('/inventory/ingredients', { params });
  return response.data.data.ingredients || [];
}

export async function createIngredientRequest(payload) {
  const response = await axiosClient.post('/inventory/ingredients', payload);
  return response.data.data.ingredient;
}

export async function createStockAdjustmentRequest(payload) {
  const response = await axiosClient.post('/inventory/adjustments', payload);
  return response.data.data;
}

export async function recordWastageRequest(payload) {
  const response = await axiosClient.post('/inventory/wastage', payload);
  return response.data.data;
}

export async function listStockMovementsRequest({
  branchId,
  ingredientId,
  page = 1,
  limit = 30,
} = {}) {
  const params = {
    page,
    limit,
    ...(branchId ? { branchId } : {}),
    ...(ingredientId ? { ingredientId } : {}),
  };
  const response = await axiosClient.get('/inventory/movements', { params });
  return response.data.data;
}
