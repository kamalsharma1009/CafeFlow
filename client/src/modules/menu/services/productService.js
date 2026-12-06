import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

/**
 * Build POST /products payload omitting blank optional strings and normalizing numeric values.
 * @param {Record<string, any>} values
 */
export function buildCreateProductPayload(values) {
  const description = emptyToUndefined(values.description);
  const imageUrl = emptyToUndefined(values.imageUrl);
  const sku = emptyToUndefined(values.sku);
  const hsnSacCode = emptyToUndefined(values.hsnSacCode);
  const variants = Array.isArray(values.variants)
    ? values.variants
        .filter((v) => v?.name?.trim())
        .map((v, idx) => ({
          name: v.name.trim(),
          price: Number(v.price),
          isDefault: Boolean(v.isDefault),
          isAvailable: Boolean(v.isAvailable ?? true),
          sortOrder: Number(v.sortOrder ?? idx),
        }))
    : [];

  return {
    categoryId: values.categoryId,
    name: values.name.trim(),
    ...(description ? { description } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(sku ? { sku } : {}),
    foodType: values.foodType,
    basePrice: Number(values.basePrice),
    taxRate: Number(values.taxRate ?? 0),
    ...(hsnSacCode ? { hsnSacCode } : {}),
    isAvailable: Boolean(values.isAvailable ?? true),
    isActive: Boolean(values.isActive ?? true),
    sortOrder: Number(values.sortOrder ?? 0),
    ...(variants.length > 0 ? { variants } : {}),
  };
}

/**
 * Build PATCH /products/:productId payload.
 * @param {Record<string, any>} values
 */
export function buildUpdateProductPayload(values) {
  return {
    categoryId: values.categoryId,
    name: values.name.trim(),
    description: emptyToNull(values.description),
    imageUrl: emptyToNull(values.imageUrl),
    sku: emptyToNull(values.sku),
    foodType: values.foodType,
    basePrice: Number(values.basePrice),
    taxRate: Number(values.taxRate ?? 0),
    hsnSacCode: emptyToNull(values.hsnSacCode),
    isAvailable: Boolean(values.isAvailable ?? true),
    isActive: Boolean(values.isActive ?? true),
    sortOrder: Number(values.sortOrder ?? 0),
  };
}

/**
 * Build POST /addons payload (`productId: null` creates a cafe-wide add-on).
 * @param {Record<string, any>} values
 */
export function buildCreateAddonPayload(values) {
  return {
    productId: values.productId ? values.productId : null,
    name: values.name.trim(),
    price: Number(values.price),
    foodType: values.foodType,
    isAvailable: Boolean(values.isAvailable ?? true),
    isActive: Boolean(values.isActive ?? true),
  };
}

/**
 * Build PATCH /addons/:addonId payload.
 * @param {Record<string, any>} values
 */
export function buildUpdateAddonPayload(values) {
  return {
    productId: values.productId ? values.productId : null,
    name: values.name.trim(),
    price: Number(values.price),
    foodType: values.foodType,
    isAvailable: Boolean(values.isAvailable ?? true),
    isActive: Boolean(values.isActive ?? true),
  };
}

/**
 * List paginated and filtered products.
 * @param {Record<string, any>} params
 */
export async function listProductsRequest(params = {}) {
  const query = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.foodType ? { foodType: params.foodType } : {}),
    ...(params.search?.trim() ? { search: params.search.trim() } : {}),
    ...(params.isAvailable !== undefined && params.isAvailable !== ''
      ? { isAvailable: String(params.isAvailable) }
      : {}),
    ...(params.includeInactive ? { includeInactive: 'true' } : {}),
  };
  const response = await axiosClient.get('/products', { params: query });
  return response.data.data;
}

export async function getProductByIdRequest(productId) {
  const response = await axiosClient.get(`/products/${productId}`);
  return response.data.data.product;
}

export async function createProductRequest(payload) {
  const response = await axiosClient.post('/products', payload);
  return response.data.data.product;
}

export async function updateProductRequest({ productId, payload }) {
  const response = await axiosClient.patch(`/products/${productId}`, payload);
  return response.data.data.product;
}

export async function deactivateProductRequest(productId) {
  const response = await axiosClient.delete(`/products/${productId}`);
  return response.data.data.product;
}

export async function addVariantRequest({ productId, payload }) {
  const response = await axiosClient.post(`/products/${productId}/variants`, payload);
  return response.data.data.variant;
}

export async function updateVariantRequest({ productId, variantId, payload }) {
  const response = await axiosClient.patch(
    `/products/${productId}/variants/${variantId}`,
    payload
  );
  return response.data.data.variant;
}

export async function deleteVariantRequest({ productId, variantId }) {
  const response = await axiosClient.delete(`/products/${productId}/variants/${variantId}`);
  return response.data.data;
}

export async function listAddonsRequest({ productId, includeInactive = false } = {}) {
  const params = {
    includeInactive: includeInactive ? 'true' : 'false',
    ...(productId ? { productId } : {}),
  };
  const response = await axiosClient.get('/addons', { params });
  return response.data.data.addons || [];
}

export async function createAddonRequest(payload) {
  const response = await axiosClient.post('/addons', payload);
  return response.data.data.addon;
}

export async function updateAddonRequest({ addonId, payload }) {
  const response = await axiosClient.patch(`/addons/${addonId}`, payload);
  return response.data.data.addon;
}

export async function deactivateAddonRequest(addonId) {
  const response = await axiosClient.delete(`/addons/${addonId}`);
  return response.data.data.addon;
}

/**
 * Fetch unified active menu (`{ categories, globalAddons }`) for POS & catalog views.
 */
export async function getActiveMenuRequest() {
  const response = await axiosClient.get('/menu');
  return response.data.data;
}

/**
 * Upload a product image file to S3-compatible object storage (Neon Storage).
 * @param {File} file
 */
export async function uploadProductImageRequest(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await axiosClient.post('/products/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}
