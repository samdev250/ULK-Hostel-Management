export class AppError extends Error {
  constructor(statusCode, message, details = undefined, code = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
    Error.captureStackTrace?.(this, AppError);
  }
}

export function sendSuccess(res, data = null, message = 'Success', statusCode = 200, meta = undefined) {
  const payload = { success: true, message, data };
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

export function sendError(res, statusCode, message, details = undefined, code = undefined) {
  const payload = { success: false, error: { message, ...(details ? { details } : {}), ...(code ? { code } : {}) } };
  return res.status(statusCode).json(payload);
}
