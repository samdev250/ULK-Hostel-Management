import { createClient } from '@supabase/supabase-js';
import { environment } from './environment.js';

let anonClient = null;
let serviceClient = null;

export function getSupabaseConfig() {
  const { url, anonKey, serviceRoleKey } = environment.supabase;
  const configured = Boolean(url && anonKey);
  return { url, anonKey, configured, hasServiceRoleKey: Boolean(serviceRoleKey) };
}

/**
 * Creates a user-scoped client so PostgreSQL Row Level Security remains effective.
 * The caller must forward the authenticated user's access token.
 */
export function createUserScopedClient(accessToken) {
  if (!accessToken) {
    throw new Error('An access token is required for a user-scoped Supabase client');
  }
  const { url, anonKey } = environment.supabase;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export function getSupabaseAdminClient() {
  if (!serviceClient) {
    const { url, serviceRoleKey } = environment.supabase;
    serviceClient = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceClient;
}

export function getSupabaseClient() {
  if (!anonClient) {
    const { url, anonKey } = environment.supabase;
    anonClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return anonClient;
}
