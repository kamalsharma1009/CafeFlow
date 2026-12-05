import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

/**
 * @typedef {Object} BranchRecord
 * @property {string} id
 * @property {string} cafeId
 * @property {string} name
 * @property {string} code
 * @property {string | null} phone
 * @property {string | null} address
 * @property {string | null} city
 * @property {string | null} state
 * @property {string | null} pincode
 * @property {boolean} isMain
 * @property {boolean} isActive
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * Build strict POST /branches payload (omitting blank optional fields).
 * @param {Record<string, any>} values
 */
export function buildCreateBranchPayload(values) {
  const phone = emptyToUndefined(values.phone);
  const address = emptyToUndefined(values.address);
  const city = emptyToUndefined(values.city);
  const state = emptyToUndefined(values.state);
  const pincode = emptyToUndefined(values.pincode);

  return {
    name: values.name.trim(),
    code: values.code.trim().toUpperCase(),
    ...(phone ? { phone } : {}),
    ...(address ? { address } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(pincode ? { pincode } : {}),
  };
}

/**
 * Build strict PATCH /branches/:branchId payload.
 * Note: `code` is immutable in backend updateBranchSchema and must not be sent.
 * @param {Record<string, any>} values
 * @param {boolean} isMain
 */
export function buildUpdateBranchPayload(values, isMain) {
  return {
    name: values.name.trim(),
    phone: emptyToNull(values.phone),
    address: emptyToNull(values.address),
    city: emptyToNull(values.city),
    state: emptyToNull(values.state),
    pincode: emptyToNull(values.pincode),
    ...(!isMain ? { isActive: Boolean(values.isActive) } : {}),
  };
}

/**
 * List all branches belonging to the authenticated cafe.
 * @returns {Promise<BranchRecord[]>}
 */
export async function listBranchesRequest() {
  const response = await axiosClient.get('/branches');
  return response.data.data.branches || [];
}

/**
 * Fetch details for a single branch.
 * @param {string} branchId
 * @returns {Promise<BranchRecord>}
 */
export async function getBranchByIdRequest(branchId) {
  const response = await axiosClient.get(`/branches/${branchId}`);
  return response.data.data.branch;
}

/**
 * Create a new branch (owner-only on backend).
 * @param {Record<string, any>} payload
 * @returns {Promise<BranchRecord>}
 */
export async function createBranchRequest(payload) {
  const response = await axiosClient.post('/branches', payload);
  return response.data.data.branch;
}

/**
 * Update an existing branch (owner-only on backend).
 * @param {{ branchId: string, payload: Record<string, any> }} params
 * @returns {Promise<BranchRecord>}
 */
export async function updateBranchRequest({ branchId, payload }) {
  const response = await axiosClient.patch(`/branches/${branchId}`, payload);
  return response.data.data.branch;
}
