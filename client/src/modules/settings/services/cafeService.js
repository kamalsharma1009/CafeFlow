import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull } from '../../../utils/formatters.js';

/**
 * @typedef {Object} CafeProfile
 * @property {string} id
 * @property {string} name
 * @property {string} slug
 * @property {'CAFE' | 'RESTAURANT' | 'CLOUD_KITCHEN' | 'BAKERY'} businessCategory
 * @property {'SINGLE_LOCATION' | 'MULTI_BRANCH' | 'CHAIN'} operatingStructure
 * @property {string | null} gstin
 * @property {'NO_GST' | 'GST_REGULAR' | 'GST_COMPOSITION'} taxMode
 * @property {string} currency
 * @property {string} timezone
 * @property {boolean} isActive
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {{ branches: number, users: number }} [_count]
 */

/**
 * Build a strict PATCH /cafes/current payload matching backend validation.
 * Converts blank GSTIN into `null` so owners can clear an existing GSTIN cleanly.
 * @param {Record<string, any>} values
 */
export function buildUpdateCafePayload(values) {
  const gstin = emptyToNull(values.gstin);

  return {
    name: values.name.trim(),
    businessCategory: values.businessCategory,
    operatingStructure: values.operatingStructure,
    gstin: gstin ? gstin.toUpperCase() : null,
    taxMode: values.taxMode,
    timezone: values.timezone.trim(),
  };
}

/**
 * Fetch the authenticated user's current cafe profile.
 * @returns {Promise<CafeProfile>}
 */
export async function getCurrentCafeRequest() {
  const response = await axiosClient.get('/cafes/current');
  return response.data.data.cafe;
}

/**
 * Update the authenticated cafe profile (owner-only on backend).
 * @param {Record<string, any>} payload
 * @returns {Promise<CafeProfile>}
 */
export async function updateCurrentCafeRequest(payload) {
  const response = await axiosClient.patch('/cafes/current', payload);
  return response.data.data.cafe;
}
