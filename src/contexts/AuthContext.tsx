"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getOwnerProfile } from "@/lib/services/profile";
import type { Profile } from "@/types/database";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isOwner: boolean;
  isRecoveryMode: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const loadOwnerProfile = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      return;
    }
    try {
      const ownerProfile = await getOwnerProfile();
      setProfile(ownerProfile);
    } catch {
      setProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadOwnerProfile(user);
  }, [loadOwnerProfile, user]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    const init = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!active) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        await loadOwnerProfile(initialSession?.user ?? null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!active) return;

      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
      }
      if (event === "SIGNED_OUT") {
        setIsRecoveryMode(false);
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await loadOwnerProfile(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadOwnerProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error("Supabase no está configurado.");
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(error.message);
    }
    setSession(data.session);
    setUser(data.user);
    await loadOwnerProfile(data.user);
  }, [loadOwnerProfile]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setIsRecoveryMode(false);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error("Supabase no está configurado.");
    }
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/admin/login/`
        : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error("Supabase no está configurado.");
    }
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      throw new Error(error.message);
    }
    setIsRecoveryMode(false);
  }, []);

  const isOwner = Boolean(user && profile && profile.user_id === user.id);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        user,
        profile,
        isOwner,
        isRecoveryMode,
        refreshProfile,
        signIn,
        signOut,
        sendPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext debe usarse dentro de AuthProvider.");
  }
  return ctx;
}
