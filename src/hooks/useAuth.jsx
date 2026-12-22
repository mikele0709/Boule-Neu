import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { configured, supabase } from '../lib/supabase.js';

const AuthContext = createContext({
  session: null,
  isAdmin: false,
  ready: true,
  signIn: async () => ({}),
  signOut: async () => {},
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(!configured);

  useEffect(() => {
    if (!configured) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Admin = eingeloggt UND in der Tabelle "admins" eingetragen.
  const userId = session?.user?.id;
  useEffect(() => {
    if (!configured || !userId) {
      setIsAdmin(false);
      return undefined;
    }
    let cancelled = false;
    supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setIsAdmin(Boolean(data));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const value = useMemo(
    () => ({
      session,
      isAdmin,
      ready,
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      signOut: () => supabase.auth.signOut(),
    }),
    [session, isAdmin, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
