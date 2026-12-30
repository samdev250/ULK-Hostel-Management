import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/auth/supabase.js';
import { authService } from '../services/auth/authService.js';
import { setAccessToken } from '../services/api/client.js';
import { AuthContext } from './authContext.js';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  const refreshProfile = useCallback(async () => {
    const response = await authService.getCurrentUser();
    setProfile(response.data.user);
    return response.data.user;
  }, []);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAccessToken(data.session?.access_token ?? null);
      if (data.session) {
        try {
          const response = await authService.getCurrentUser();
          if (active) setProfile(response.data.user);
        } catch {
          if (active) setProfile(null);
        }
      }
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAccessToken(nextSession?.access_token ?? null);
      if (!nextSession) {
        setProfile(null);
      } else if (active) {
        authService.getCurrentUser()
          .then((response) => { if (active) setProfile(response.data.user); })
          .catch(() => { if (active) setProfile(null); });
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    const result = await authService.signIn(credentials);
    setSession(result.session);
    setAccessToken(result.session?.access_token ?? null);
    setProfile(result.user);
    return result;
  }, []);

  const signUp = useCallback(async (credentials) => authService.signUp(credentials), []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    setProfile(null);
    setAccessToken(null);
  }, []);

  const value = useMemo(
    () => ({ session, profile, loading, isAuthenticated: Boolean(session), signIn, signUp, signOut, refreshProfile }),
    [session, profile, loading, signIn, signUp, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
