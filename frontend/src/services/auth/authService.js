import { apiClient, setAccessToken } from '../api/client.js';
import { supabase } from './supabase.js';

export const authService = {
  async signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setAccessToken(data.session.access_token);
    try {
      const me = await apiClient.get('/auth/me');
      return { session: data.session, user: me.data.user };
    } catch (profileError) {
      setAccessToken(null);
      await supabase.auth.signOut();
      throw profileError;
    }
  },

  async signUp({ email, password, fullName }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  getCurrentUser() {
    return apiClient.get('/auth/me');
  },
};
