import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

/**
 * Build POST /categories payload omitting blank optional strings.
 * @param {Record<string, any>} values
 */
export function buildCreateCategoryPayload(values) {
  const description = emptyToUndefined(values.description);
  return {
    name: values.name.trim(),
    ...(description ? { description } : {}),
    sortOrder: Number(values.sortOrder ?? 0),
    isActive: Boolean(values.isActive ?? true),
  };
}

/**
 * Build PATCH /categories/:categoryId payload allowing null to clear description.
 * @param {Record<string, any>} values
 */
export function buildUpdateCategoryPayload(values) {
  return {
    name: values.name.trim(),
    description: emptyToNull(values.description),
    sortOrder: Number(values.sortOrder ?? 0),
    isActive: Boolean(values.isActive ?? true),
  };
}

/**
 * List menu categories for the authenticated cafe.
 * @param {{ includeInactive?: boolean }} [params]
 */
export async function listCategoriesRequest({ includeInactive = false } = {}) {
  const response = await axiosClient.get('/categories', {
    params: { includeInactive: includeInactive ? 'true' : 'false' },
  });
  return response.data.data.categories || [];
}

/**
 * Create a menu category (owner-only).
 * @param {Record<string, any>} payload
 */
export async function createCategoryRequest(payload) {
  const response = await axiosClient.post('/categories', payload);
  return response.data.data.category;
}

/**
 * Update a menu category (owner-only).
 * @param {{ categoryId: string, payload: Record<string, any> }} params
 */
export async function updateCategoryRequest({ categoryId, payload }) {
  const response = await axiosClient.patch(`/categories/${categoryId}`, payload);
  return response.data.data.category;
}

/**
 * Permanently delete an empty category (owner-only; backend returns 409 if products exist).
 * @param {string} categoryId
 */
export async function deleteCategoryRequest(categoryId) {
  const response = await axiosClient.delete(`/categories/${categoryId}`);
  return response.data.data;
}
