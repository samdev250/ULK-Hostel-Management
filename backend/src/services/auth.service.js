import { getSupabaseClient, createUserScopedClient } from '../config/supabase.js';
import { AppError } from '../utils/response.js';

export async function registerUser({ email, password, fullName }) {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) {
    throw new AppError(400, error.message, undefined, 'REGISTRATION_FAILED');
  }
  if (!data.user) {
    throw new AppError(400, 'Unable to complete registration', undefined, 'REGISTRATION_FAILED');
  }

  return {
    user: data.user,
    session: data.session,
    profile: data.session
      ? await getProfile(data.session.access_token, data.user.id)
      : { id: data.user.id, email, full_name: fullName, role: 'student' },
  };
}

export async function loginUser({ email, password }) {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error || !data.session) {
    throw new AppError(401, 'Invalid email or password', undefined, 'INVALID_CREDENTIALS');
  }

  return {
    user: data.user,
    session: data.session,
    profile: await getProfile(data.session.access_token, data.user.id),
  };
}

export async function getProfile(accessToken, userId) {
  const client = createUserScopedClient(accessToken);
  let resolvedUserId = userId;
  if (!resolvedUserId) {
    const { data: userData, error: userError } = await client.auth.getUser(accessToken);
    if (userError || !userData?.user) {
      throw new AppError(401, 'Invalid or expired access token', undefined, 'INVALID_TOKEN');
    }
    resolvedUserId = userData.user.id;
  }

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', resolvedUserId)
    .maybeSingle();

  if (error) {
    throw new AppError(503, 'Unable to load profile', undefined, 'PROFILE_LOOKUP_FAILED');
  }
  return data;
}

export async function logoutUser(accessToken) {
  const client = createUserScopedClient(accessToken);
  const { error } = await client.auth.signOut();
  if (error) {
    throw new AppError(400, error.message, undefined, 'LOGOUT_FAILED');
  }
  return true;
}
