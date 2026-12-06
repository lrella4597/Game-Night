"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { APP_SCHEME, isNativeApp, openNativeSignIn } from "@/lib/native";
import type { User, Session, AuthError } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  signInWithMagicLink: (email: string) => Promise<{ error: AuthError | null }>;
  /** next: path to return to after sign-in (defaults to the current page) */
  signInWithGoogle: (next?: string) => Promise<{ error: AuthError | null }>;
  /** Sign in with Apple. Same as Google; required by the App Store */
  signInWithApple: (next?: string) => Promise<{ error: AuthError | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_DEBUG = process.env.NEXT_PUBLIC_AUTH_DEBUG === 'true';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (AUTH_DEBUG) {
        console.log('[Auth] getSession result:', session ? `user=${session.user.email}` : 'no session');
      }
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (AUTH_DEBUG) {
        console.log('[Auth] onAuthStateChange:', event, session ? `user=${session.user.email}` : 'no session');
      }
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Always send people back to the site they started on (live site, deploy
  // preview, or the app), never a hard-coded domain.
  const signInWithMagicLink = async (email: string) => {
    const base = window.location.origin;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: base,
      },
    });
    return { error };
  };

  // Google and Apple. In a browser: the normal redirect. In the iPhone app:
  // Safari's secure sheet, then back to the app through its link scheme
  // (Google refuses to sign in inside an app's web view).
  const signInWithProvider = async (provider: "google" | "apple", next?: string) => {
    const returnTo = next ?? `${window.location.pathname}${window.location.search}`;
    const native = isNativeApp();
    const redirectTo = native
      ? `${APP_SCHEME}://auth?next=${encodeURIComponent(returnTo)}`
      : `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}`;
    if (AUTH_DEBUG) {
      console.log(`[Auth] ${provider} redirectTo:`, redirectTo);
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: native },
    });
    if (native && !error && data?.url) await openNativeSignIn(data.url);
    if (AUTH_DEBUG && error) {
      console.log(`[Auth] ${provider} error:`, error.message);
    }
    return { error };
  };

  const signInWithGoogle = (next?: string) => signInWithProvider("google", next);
  const signInWithApple = (next?: string) => signInWithProvider("apple", next);

  const value = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    signInWithMagicLink,
    signInWithGoogle,
    signInWithApple,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
