import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/supabase';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';

interface SignUpResult {
  error: Error | null;
  user?: SupabaseUser | null;
}

interface AuthContextProps {
  user: SupabaseUser | null;
  signUp: (
    email: string,
    password: string,
    userMetadata?: Record<string, any> // NEW: optional metadata
  ) => Promise<SignUpResult>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextProps>({} as AuthContextProps);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    const fetchSession = async () => {
      const { data, error } = await supabase.auth.getSession();
  
      if (error) {
        console.error("Error fetching session:", error.message);
      }
  
      if (data?.session?.user) {
        setUser(data.session.user);
      }
    };
  
    fetchSession(); // Fetch session on mount
  
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        console.log("Auth state changed:", session?.user);
        setUser(session?.user ?? null);
      }
    );
  
    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);
  
  /**
   * signUp: Create a new user with email & password, optionally passing user metadata
   *  - userMetadata -> stored in raw_user_meta_data for the new user
   *  - Depending on your Supabase Auth settings, the session may be null if email confirmation is required
   */
  const signUp = async (
    email: string,
    password: string,
    userMetadata?: Record<string, any> // <--- NEW param
  ): Promise<SignUpResult> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userMetadata, // <--- passes to raw_user_meta_data
        },
      });

      if (error) {
        return { error };
      }

      // If email confirmation is enabled, data.session might be null
      if (!data.session) {
        // This means the user must verify their email before being 'logged in'
        return { error: null, user: null };
      }

      setUser(data.session.user);
      return { error: null, user: data.session.user };
    } catch (err) {
      return { error: new Error((err as Error).message) };
    }
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { error };
    }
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
