import { normalizeApiError } from '../../utils/errorNormalizer.js';

/**
 * Normalize an API error and optionally apply server-side field validation errors
 * onto a React Hook Form instance via `setError`.
 *
 * @param {unknown} error
 * @param {(name: string, error: { type: string, message: string }) => void} [setError]
 * @param {string[]} [allowedFields]
 * @returns {import('../../utils/errorNormalizer.js').NormalizedApiError}
 */
export function handleApiError(error, setError, allowedFields) {
  const normalized = normalizeApiError(error);

  if (typeof setError === 'function' && Object.keys(normalized.fieldErrors).length > 0) {
    for (const [field, message] of Object.entries(normalized.fieldErrors)) {
      if (!allowedFields || allowedFields.includes(field)) {
        setError(field, { type: 'server', message });
      }
    }
  }

  return normalized;
}
