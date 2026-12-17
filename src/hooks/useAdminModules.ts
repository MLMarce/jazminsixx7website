"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { listOwnerServices } from "@/lib/services/services";
import { listOwnerGallery } from "@/lib/services/gallery";
import { listOwnerSocialLinks } from "@/lib/services/social";
import { listOwnerPaymentMethods } from "@/lib/services/payments";
import {
  getDashboardStats,
  getOwnerSiteSettings,
  listPendingDeletions,
} from "@/lib/services/settings";
import type {
  CloudinaryPendingDeletion,
  DashboardStats,
  GalleryItem,
  PaymentMethodWithImages,
  ServiceWithVariants,
  SiteSettings,
  SocialLink,
} from "@/types/database";

export function useProfile() {
  const { profile, refreshProfile } = useAuth();
  return { profile, refreshProfile };
}

export function useServices() {
  const { profile } = useAuth();
  const [services, setServices] = useState<ServiceWithVariants[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listOwnerServices(profile.id);
      setServices(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando servicios.");
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { services, loading, error, reload };
}

export function useGallery() {
  const { profile } = useAuth();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listOwnerGallery(profile.id);
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando galería.");
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, loading, error, reload };
}

export function useSocialLinks() {
  const { profile } = useAuth();
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listOwnerSocialLinks(profile.id);
      setLinks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando redes.");
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { links, loading, error, reload };
}

export function usePaymentMethods() {
  const { profile } = useAuth();
  const [methods, setMethods] = useState<PaymentMethodWithImages[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listOwnerPaymentMethods(profile.id);
      setMethods(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error cargando métodos de pago.",
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { methods, loading, error, reload };
}

export function useSiteSettings() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getOwnerSiteSettings(profile.id);
      setSettings(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error cargando configuración.",
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { settings, loading, error, reload };
}

export function useDashboardData() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingDeletions, setPendingDeletions] = useState<
    CloudinaryPendingDeletion[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const [s, pending] = await Promise.all([
        getDashboardStats(profile.id),
        listPendingDeletions(profile.id),
      ]);
      setStats(s);
      setPendingDeletions(pending);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error cargando estadísticas.",
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { stats, pendingDeletions, loading, error, reload };
}
