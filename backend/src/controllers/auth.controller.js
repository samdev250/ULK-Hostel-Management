import { registerUser, loginUser, logoutUser } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

function formatSession(res, result, message, statusCode = 200) {
  return sendSuccess(
    res,
    {
      access_token: result.session?.access_token ?? null,
      refresh_token: result.session?.refresh_token ?? null,
      expires_at: result.session?.expires_at ?? null,
      user: result.user,
      profile: result.profile,
    },
    message,
    statusCode,
  );
}

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  if (!result.session) {
    return sendSuccess(
      res,
      { requires_email_confirmation: true, user: result.user, profile: result.profile },
      'Registration successful; please confirm your email before signing in',
      201,
    );
  }
  return formatSession(res, result, 'Registration successful', 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  return formatSession(res, result, 'Signed in successfully');
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user }, 'Authenticated user');
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.accessToken);
  return sendSuccess(res, null, 'Signed out successfully');
});
