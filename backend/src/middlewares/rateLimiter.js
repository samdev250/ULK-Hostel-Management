import rateLimit from 'express-rate-limit';
import { environment } from '../config/environment.js';

export const apiRateLimiter = rateLimit({
  windowMs: environment.rateLimitWindowMs,
  max: environment.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many requests, please try again later', code: 'RATE_LIMITED' },
  },
});
