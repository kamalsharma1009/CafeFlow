/**
 * @typedef {Object} ApiFieldError
 * @property {string} [field]
 * @property {string} message
 */

/**
 * @typedef {Object} NormalizedApiError
 * @property {number | null} status
 * @property {string} message
 * @property {ApiFieldError[]} errors
 * @property {Record<string, string>} fieldErrors
 * @property {boolean} isNetworkError
 * @property {boolean} isUnauthorized
 * @property {boolean} isForbidden
 * @property {boolean} isValidationError
 * @property {unknown} originalError
 */

/**
 * Strip backend Zod path prefixes (e.g., "body.email" -> "email") so
 * server validation errors map cleanly to React Hook Form field names.
 * @param {string | undefined} rawField
 * @returns {string}
 */
export function normalizeFieldName(rawField) {
  if (!rawField || typeof rawField !== 'string') return '';
  return rawField.replace(/^(body|query|params)\./, '');
}

/**
 * Normalize an Axios error or arbitrary error into a predictable shape
 * preserving backend validation messages and distinguishing network failures.
 * @param {any} error
 * @returns {NormalizedApiError}
 */
export function normalizeApiError(error) {
  if (error && error.__isNormalizedApiError) {
    return error;
  }

  const response = error?.response;
  const status = typeof response?.status === 'number' ? response.status : null;
  const isNetworkError = !response;

  const data = response?.data;
  const rawErrors = Array.isArray(data?.errors) ? data.errors : [];

  /** @type {Record<string, string>} */
  const fieldErrors = {};
  for (const item of rawErrors) {
    const key = normalizeFieldName(item?.field);
    if (key && item?.message && !fieldErrors[key]) {
      fieldErrors[key] = item.message;
    }
  }

  let message = 'An unexpected error occurred. Please try again.';
  if (isNetworkError) {
    message =
      error?.code === 'ECONNABORTED'
        ? 'The request timed out. Please check your connection and try again.'
        : 'Unable to reach the CafeFlow server. Check your internet connection and try again.';
  } else if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    message = data.message;
  } else if (status === 401) {
    message = 'Your session is invalid or has expired. Please sign in again.';
  } else if (status === 403) {
    message = 'You do not have permission to perform this action.';
  } else if (status >= 500) {
    message = 'Server error. Please try again in a moment.';
  }

  const normalized = {
    __isNormalizedApiError: true,
    status,
    message,
    errors: rawErrors,
    fieldErrors,
    isNetworkError,
    isUnauthorized: status === 401,
    isForbidden: status === 403,
    isValidationError: status === 400 && rawErrors.length > 0,
    originalError: error,
  };

  return normalized;
}
