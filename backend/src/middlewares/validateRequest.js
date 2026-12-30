import { AppError } from '../utils/response.js';

/**
 * Validates req.body, req.query and req.params against Zod schemas.
 * Usage: validateRequest({ body: schema, query: schema, params: schema })
 */
export function validateRequest(schemas = {}) {
  return (req, _res, next) => {
    for (const [location, schema] of Object.entries(schemas)) {
      if (!schema || !req[location]) continue;
      const result = schema.safeParse(req[location]);
      if (!result.success) {
        return next(new AppError(400, 'Validation failed', result.error.flatten(), 'VALIDATION_ERROR'));
      }
      req[location] = result.data;
    }
    return next();
  };
}
