import { env } from './env.js';

/**
 * Lightweight structured logger.
 */
export const logger = {
  info(message, meta = undefined) {
    if (env.NODE_ENV === 'test') return;
    console.log(JSON.stringify({ level: 'info', message, ...(meta ? { meta } : {}), timestamp: new Date().toISOString() }));
  },
  warn(message, meta = undefined) {
    if (env.NODE_ENV === 'test') return;
    console.warn(JSON.stringify({ level: 'warn', message, ...(meta ? { meta } : {}), timestamp: new Date().toISOString() }));
  },
  error(message, meta = undefined) {
    console.error(JSON.stringify({ level: 'error', message, ...(meta ? { meta } : {}), timestamp: new Date().toISOString() }));
  },
};
