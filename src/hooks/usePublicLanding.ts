"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPublicLandingData } from "@/lib/services/landing";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { PublicLandingData } from "@/types/database";

const EMPTY_LANDING: PublicLandingData = {
  profile: null,
  services: [],
  gallery: [],
  socialLinks: [],
  paymentMethods: [],
  siteSettings: null,
};

export function usePublicLanding() {
  const configured = isSupabaseConfigured();
  const [data, setData] = useState<PublicLandingData>(EMPTY_LANDING);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!configured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await fetchPublicLandingData();
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al cargar la información del perfil.",
      );
    } finally {
      setLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return {
    configured,
    data,
    loading,
    error,
    reload,
  };
}
