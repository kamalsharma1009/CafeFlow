import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

/**
 * Build the strict backend payload for POST /auth/register-cafe.
 * Strips client-only fields (`confirmPassword`) and omits blank optional fields
 * so backend Zod `.strict()` and `.min()`/`.regex()` rules never reject empty strings.
 *
 * @param {Record<string, any>} values
 */
export function buildRegisterCafePayload(values) {
  const gstin = emptyToUndefined(values.gstin)?.toUpperCase();
  const branchPhone = emptyToUndefined(values.branchPhone);
  const address = emptyToUndefined(values.address);
  const city = emptyToUndefined(values.city);
  const state = emptyToUndefined(values.state);
  const pincode = emptyToUndefined(values.pincode);
  const phone = emptyToUndefined(values.phone);

  return {
    cafeName: values.cafeName.trim(),
    businessCategory: values.businessCategory,
    operatingStructure: values.operatingStructure,
    taxMode: values.taxMode,
    mainBranchName: values.mainBranchName.trim(),
    ownerName: values.ownerName.trim(),
    email: values.email.trim().toLowerCase(),
    password: values.password,
    ...(gstin ? { gstin } : {}),
    ...(branchPhone ? { branchPhone } : {}),
    ...(address ? { address } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(pincode ? { pincode } : {}),
    ...(phone ? { phone } : {}),
  };
}

/**
 * Register a cafe, its primary owner, and main branch in one atomic backend call.
 * Note: Never retries automatically on timeout to avoid duplicate registration ambiguity.
 *
 * @param {Record<string, any>} payload
 * @returns {Promise<import('../../auth/services/authService.js').AuthSessionPayload>}
 */
export async function registerCafeRequest(payload) {
  const response = await axiosClient.post('/auth/register-cafe', payload, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data.data;
}
