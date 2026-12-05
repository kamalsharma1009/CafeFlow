import axios from 'axios';
import { normalizeApiError } from '../../utils/errorNormalizer.js';
import {
  clearAccessToken,
  getAccessToken,
  notifySessionExpired,
  notifySessionUpdated,
  setAccessToken,
} from '../../utils/tokenManager.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

/**
 * Centralized Axios client configured for credentialed HttpOnly cookie requests
 * and in-memory JWT Bearer authentication.
 */
export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/** @type {Promise<{ accessToken: string, user: object, cafe: object, branch: object }> | null} */
let activeRefreshPromise = null;

/**
 * Execute a single-flight POST /auth/refresh request.
 * Concurrent callers share the exact same in-flight promise so refresh tokens
 * are never rotated twice concurrently (which triggers backend reuse detection).
 */
export async function performSingleFlightRefresh() {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await axiosClient.post(
        '/auth/refresh',
        {},
        {
          skipAuth: true,
          skipAuthRefresh: true,
        }
      );

      const sessionData = response?.data?.data;
      if (!sessionData?.accessToken) {
        throw new Error('Refresh response did not include an accessToken.');
      }

      setAccessToken(sessionData.accessToken);
      notifySessionUpdated(sessionData);
      return sessionData;
    } catch (error) {
      const normalized = normalizeApiError(error);
      // Only treat explicit 401/403 responses from /auth/refresh as an invalid/expired session.
      // Temporary network failures must not clear session state as expired.
      if (normalized.isUnauthorized || normalized.isForbidden) {
        clearAccessToken();
        notifySessionExpired(normalized);
      }
      throw normalized;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

axiosClient.interceptors.request.use(
  (config) => {
    if (!config.skipAuth) {
      const token = getAccessToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const normalized = normalizeApiError(error);

    // Network/timeout failures are surfaced directly without triggering auth expiry.
    if (normalized.isNetworkError || !originalRequest) {
      return Promise.reject(normalized);
    }

    const requestUrl = originalRequest.url || '';
    const isAuthBypassRoute =
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register-cafe');

    if (
      normalized.status !== 401 ||
      originalRequest._retry ||
      originalRequest.skipAuthRefresh ||
      isAuthBypassRoute
    ) {
      return Promise.reject(normalized);
    }

    originalRequest._retry = true;

    try {
      const sessionData = await performSingleFlightRefresh();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${sessionData.accessToken}`;
      return axiosClient.request(originalRequest);
    } catch (refreshError) {
      return Promise.reject(normalizeApiError(refreshError));
    }
  }
);
