/**
 * Wraps an async Express route handler and forwards rejections to next().
 * @param {Function} fn
 */
export function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
