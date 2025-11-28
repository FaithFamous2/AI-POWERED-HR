import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient, getServerUrl, getAuthHeaders } from '../utils/supabase/client';

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  avatar_url?: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, role: string) => Promise<void>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    // Check for existing session
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (session?.access_token) {
        setAccessToken(session.access_token);
        await fetchUserData(session.access_token);
      }
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchUserData(token: string) {
    try {
      const response = await fetch(getServerUrl('/auth/me'), {
        headers: getAuthHeaders(token),
      });
      
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else if (response.status === 404) {
        // User data doesn't exist (OAuth first-time login)
        // Create user profile automatically
        const { data: { user: authUser } } = await supabase.auth.getUser(token);
        if (authUser) {
          await createUserProfile(authUser, token);
        }
      }
    } catch (error) {
      console.error('Fetch user data error:', error);
    }
  }

  async function createUserProfile(authUser: any, token: string) {
    try {
      const response = await fetch(getServerUrl('/auth/create-profile'), {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify({
          email: authUser.email,
          full_name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0],
          role: 'Recruiter', // Default role for OAuth users
          avatar_url: authUser.user_metadata?.avatar_url || null,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error('Create user profile error:', error);
    }
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw error;
    }

    if (data.session?.access_token) {
      setAccessToken(data.session.access_token);
      await fetchUserData(data.session.access_token);
    }
  }

  async function signUp(email: string, password: string, fullName: string, role: string) {
    const response = await fetch(getServerUrl('/auth/signup'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, password, full_name: fullName, role }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Sign up failed');
    }

    // Sign in after successful signup
    await signIn(email, password);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setAccessToken(null);
  }

  async function signInWithGoogle() {
    // Sign in with Google OAuth
    // IMPORTANT: You must complete setup at https://supabase.com/docs/guides/auth/social-login/auth-google
    // Otherwise you'll get a "provider is not enabled" error
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      throw error;
    }

    // Note: The actual sign-in happens on redirect, so we don't set state here
    // The session will be picked up by checkSession() after redirect
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      throw error;
    }
  }

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, signIn, signUp, signOut, signInWithGoogle, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
