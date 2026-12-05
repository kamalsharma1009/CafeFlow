/**
 * Send a standardized success response.
 * @param {import('express').Response} res
 * @param {unknown} data
 * @param {string} [message='Success']
 * @param {number} [statusCode=200]
 */
export function sendSuccess(res, data = {}, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

/**
 * Send a standardized error response.
 * @param {import('express').Response} res
 * @param {string} message
 * @param {number} [statusCode=500]
 * @param {Array<{field?: string, message: string}>} [errors=[]]
 */
export function sendError(res, message, statusCode = 500, errors = []) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
