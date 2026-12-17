"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getOwnerProfile } from "@/lib/services/profile";
import type { Profile } from "@/types/database";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  profileLoading: boolean;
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
  const [profileLoading, setProfileLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const loadedUserIdRef = useRef<string | null>(null);

  const loadOwnerProfile = useCallback(async (userId: string | null) => {
    if (!userId) {
      loadedUserIdRef.current = null;
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    try {
      const ownerProfile = await getOwnerProfile(userId);
      loadedUserIdRef.current = userId;
      setProfile(ownerProfile);
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadOwnerProfile(user?.id ?? null);
  }, [loadOwnerProfile, user?.id]);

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

        if (initialSession?.user?.id) {
          await loadOwnerProfile(initialSession.user.id);
        } else {
          setProfile(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    // IMPORTANTE: Mantener el callback de onAuthStateChange 100% síncrono.
    // Hacer await a llamadas de Supabase dentro de onAuthStateChange provoca deadlock
    // con el lock interno de GoTrueClient durante signInWithPassword.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
      }
      if (event === "SIGNED_OUT") {
        setIsRecoveryMode(false);
        loadedUserIdRef.current = null;
        setProfile(null);
        setProfileLoading(false);
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);

      const nextUserId = nextSession?.user?.id ?? null;
      if (nextUserId && nextUserId !== loadedUserIdRef.current) {
        setProfileLoading(true);
        setTimeout(() => {
          if (active) {
            void loadOwnerProfile(nextUserId);
          }
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadOwnerProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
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
      if (data.user?.id) {
        await loadOwnerProfile(data.user.id);
      }
    },
    [loadOwnerProfile],
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    loadedUserIdRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setProfileLoading(false);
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
        profileLoading,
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
