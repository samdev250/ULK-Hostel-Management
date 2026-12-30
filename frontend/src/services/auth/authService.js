import { apiClient, setAccessToken } from '../api/client.js';
import { supabase } from './supabase.js';

function requireSupabaseClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel, then redeploy.');
  }
  return supabase;
}

export const authService = {
  async signIn({ email, password }) {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setAccessToken(data.session.access_token);
    try {
      const me = await apiClient.get('/auth/me');
      return { session: data.session, user: me.data.user };
    } catch (profileError) {
      setAccessToken(null);
      await client.auth.signOut();
      throw profileError;
    }
  },

  async signUp({ email, password, fullName }) {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await requireSupabaseClient().auth.signOut();
    if (error) throw error;
  },

  getCurrentUser() {
    return apiClient.get('/auth/me');
  },
};
