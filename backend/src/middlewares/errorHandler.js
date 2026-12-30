import { ZodError } from 'zod';
import { AppError, sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

export function errorHandler(error, req, res, _next) {
  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message, error.details, error.code);
  }

  if (error instanceof ZodError) {
    return sendError(res, 400, 'Validation failed', error.flatten(), 'VALIDATION_ERROR');
  }

  if (error?.type === 'entity.too.large') {
    return sendError(res, 413, 'Request payload is too large', undefined, 'PAYLOAD_TOO_LARGE');
  }

  if (error?.message?.includes('not allowed by CORS')) {
    return sendError(res, 403, error.message, undefined, 'CORS_DENIED');
  }

  logger.error('Unhandled error', {
    method: req.method,
    path: req.originalUrl,
    message: error.message,
    stack: error.stack,
  });

  return sendError(res, 500, 'Internal server error', undefined, 'INTERNAL_ERROR');
}
