import crypto from 'node:crypto';

/**
 * Generate a cryptographically secure random token (hex).
 * @param {number} [bytes=48]
 * @returns {string}
 */
export function generateRandomToken(bytes = 48) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Hash a token using SHA-256 for safe database storage.
 * @param {string} token
 * @returns {string}
 */
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Create a URL-safe slug from a cafe name plus a short random suffix.
 * @param {string} name
 * @returns {string}
 */
export function createCafeSlug(name) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'cafe'}-${suffix}`;
}
