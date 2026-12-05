/**
 * In-memory access-token store and stable auth callback bridge.
 *
 * Security rules:
 * - Access tokens live strictly in module memory (never localStorage, sessionStorage, or JS cookies).
 * - Refresh tokens are managed exclusively by the backend via HttpOnly cookies.
 * - Axios interceptors read tokens and notify AuthContext through this module so they
 *   never rely on stale React component closures or call React hooks.
 */

/** @type {string | null} */
let accessToken = null;

/** @type {{ onSessionUpdated?: (session: object) => void, onSessionExpired?: (error?: object) => void }} */
let authCallbacks = {};

let expiryNotified = false;

/**
 * Read the current in-memory JWT access token.
 * @returns {string | null}
 */
export function getAccessToken() {
  return accessToken;
}

/**
 * Store a new JWT access token in memory and reset the expiry-notification guard.
 * @param {string | null} token
 */
export function setAccessToken(token) {
  accessToken = token || null;
  if (accessToken) {
    expiryNotified = false;
  }
}

/**
 * Remove the in-memory JWT access token.
 */
export function clearAccessToken() {
  accessToken = null;
}

/**
 * Register AuthContext handlers invoked by Axios refresh interceptors.
 * @param {{ onSessionUpdated?: (session: object) => void, onSessionExpired?: (error?: object) => void }} callbacks
 */
export function setAuthCallbacks(callbacks) {
  authCallbacks = callbacks || {};
}

/**
 * Reset callback state (mainly for isolated tests).
 */
export function resetTokenManager() {
  accessToken = null;
  authCallbacks = {};
  expiryNotified = false;
}

/**
 * Notify AuthContext when single-flight refresh obtains fresh session data.
 * @param {object} sessionData
 */
export function notifySessionUpdated(sessionData) {
  authCallbacks.onSessionUpdated?.(sessionData);
}

/**
 * Notify AuthContext once when a refresh attempt definitively fails with 401/403.
 * Guarded so simultaneous failing requests do not trigger repeated redirects.
 * @param {object} [error]
 */
export function notifySessionExpired(error) {
  if (expiryNotified) return;
  expiryNotified = true;
  authCallbacks.onSessionExpired?.(error);
}
