import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../supabase';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';

interface AuthContextProps {
  user: SupabaseUser | null;
  signUp: (email: string, password: string) => Promise<{ error: Error | null; user?: SupabaseUser | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextProps>({} as AuthContextProps);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    // Check if a user session already exists
    supabase.auth.getSession().then(({ data, error }) => {
      if (!error && data.session) {
        setUser(data.session.user);
      }
    });

    // Listen for auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });

      if (error) return { error };

      // Supabase requires email confirmation (depending on settings),
      // so session might be null immediately after sign-up.
      if (!data.session) {
        return { error: null, user: null }; // User must confirm email before login
      }

      setUser(data.session.user); // Set user state
      return { error: null, user: data.session.user };
    } catch (err) {
      return { error: new Error((err as Error).message) };
    }
  };
  // const signUp = async (email: string, password: string) => {
  //   const { data, error } = await supabase.auth.signUp({ email, password });

  //   if (error) return { error };

  //   // No email confirmation needed, user is immediately logged in
  //   setUser(data.user);
  //   return { error: null };
  // };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) return { error };

    setUser(data.user);
    return { error: null };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    setUser(null);
    return { error };
  };

  return (
    <AuthContext.Provider value={{ user, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
