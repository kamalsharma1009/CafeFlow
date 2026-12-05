/**
 * Format an ISO timestamp for Indian hospitality display in IST.
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/**
 * Convert empty or whitespace-only string inputs into undefined so optional
 * strict-schema fields are omitted instead of failing min-length/regex checks.
 * @param {string | null | undefined} value
 * @returns {string | undefined}
 */
export function emptyToUndefined(value) {
  if (typeof value !== 'string') return value ?? undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Convert empty or whitespace-only string inputs into null for PATCH payloads
 * that explicitly allow clearing nullable fields.
 * @param {string | null | undefined} value
 * @returns {string | null}
 */
export function emptyToNull(value) {
  if (typeof value !== 'string') return value ?? null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
