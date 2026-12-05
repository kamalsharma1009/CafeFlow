import { axiosClient, performSingleFlightRefresh } from '../../../services/api/axiosClient.js';

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} cafeId
 * @property {string | null} branchId
 * @property {string} fullName
 * @property {string} email
 * @property {string | null} phone
 * @property {boolean} isOwner
 * @property {boolean} isPrimaryOwner
 * @property {boolean} isActive
 * @property {string | null} lastLoginAt
 * @property {string} createdAt
 */

/**
 * @typedef {Object} AuthSessionPayload
 * @property {string} accessToken
 * @property {AuthUser} user
 * @property {object} cafe
 * @property {object | null} branch
 */

/**
 * Authenticate a user with email and password.
 * Sets HttpOnly refresh cookie via backend response.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<AuthSessionPayload>}
 */
export async function loginRequest(credentials) {
  const response = await axiosClient.post('/auth/login', credentials, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data.data;
}

/**
 * Refresh the active session using the HttpOnly refresh cookie (single-flight).
 * @returns {Promise<AuthSessionPayload>}
 */
export async function refreshSessionRequest() {
  return performSingleFlightRefresh();
}

/**
 * Revoke the current backend session and clear the refresh cookie.
 * Sends Bearer token if available alongside the HttpOnly cookie.
 */
export async function logoutRequest() {
  await axiosClient.post(
    '/auth/logout',
    {},
    {
      skipAuthRefresh: true,
    }
  );
}

/**
 * Revoke all active sessions for the current user across devices.
 */
export async function logoutAllRequest() {
  await axiosClient.post(
    '/auth/logout-all',
    {},
    {
      skipAuthRefresh: true,
    }
  );
}

/**
 * Fetch the currently authenticated user, cafe, and assigned branch.
 * @returns {Promise<{ user: AuthUser, cafe: object, branch: object | null }>}
 */
export async function fetchCurrentUserRequest() {
  const response = await axiosClient.get('/auth/me');
  return response.data.data;
}
