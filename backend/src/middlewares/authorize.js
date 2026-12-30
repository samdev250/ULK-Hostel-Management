import { AppError } from '../utils/response.js';

export const ROLES = Object.freeze({
  STUDENT: 'student',
  ADMIN: 'admin',
  STAFF: 'staff',
});

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required', undefined, 'UNAUTHENTICATED'));
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action', undefined, 'FORBIDDEN'));
    }
    return next();
  };
}

export const requireAdmin = authorize(ROLES.ADMIN);
export const requireStudent = authorize(ROLES.STUDENT);
export const requireAuthenticated = authorize();
