import { getSupabaseAdminClient, createUserScopedClient } from '../config/supabase.js';
import { AppError } from '../utils/response.js';

function extractBearerToken(header) {
  if (!header || typeof header !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

/**
 * Verifies the Supabase access token and attaches the trusted identity to req.user.
 * Never derives roles from the request body or client-supplied headers.
 */
export async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return next(new AppError(401, 'Authentication required', undefined, 'UNAUTHENTICATED'));
    }

    const client = createUserScopedClient(token);
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) {
      return next(new AppError(401, 'Invalid or expired access token', undefined, 'INVALID_TOKEN'));
    }

    // The role lookup is server-trusted. An anonymous client is subject to RLS
    // and can return no profile, which would incorrectly downgrade admins to students.
    const { data: profile, error: profileError } = await getSupabaseAdminClient()
      .from('profiles')
      .select('id, role, full_name, is_verified')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      return next(new AppError(503, 'Unable to load user profile', undefined, 'PROFILE_LOOKUP_FAILED'));
    }

    req.user = {
      id: data.user.id,
      email: data.user.email,
      role: profile?.role ?? 'student',
      fullName: profile?.full_name ?? null,
      isVerified: profile?.is_verified ?? false,
    };
    req.accessToken = token;

    return next();
  } catch (error) {
    return next(error);
  }
}
