import { requireSupabaseClient } from "@/lib/supabase/client";
import { deleteCloudinaryResource } from "@/lib/cloudinary/upload";
import { getVisitStats } from "@/lib/services/visits";
import type {
  CloudinaryPendingDeletion,
  DashboardStats,
  SiteSettings,
  SiteSettingsExtra,
  VisitorStatsSummary,
} from "@/types/database";

export async function getOwnerSiteSettings(
  profileId: string,
): Promise<SiteSettings | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle<SiteSettings>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateOwnerSiteSettings(
  profileId: string,
  payload: {
    primary_color: string;
    secondary_color: string;
    background_color: string;
    settings: SiteSettingsExtra;
  },
): Promise<SiteSettings> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("site_settings")
    .upsert(
      {
        profile_id: profileId,
        primary_color: payload.primary_color,
        secondary_color: payload.secondary_color,
        background_color: payload.background_color,
        settings: payload.settings,
      },
      { onConflict: "profile_id" },
    )
    .select("*")
    .single<SiteSettings>();

  if (error) throw new Error(error.message);
  return data;
}

export async function getDashboardStats(
  profileId: string,
): Promise<DashboardStats> {
  const supabase = requireSupabaseClient();

  const [servicesRes, galleryRes, socialRes, paymentsRes, pendingRes] =
    await Promise.all([
      supabase
        .from("services")
        .select("id, is_active, service_variants(id, is_active)")
        .eq("profile_id", profileId),
      supabase
        .from("gallery")
        .select("id, is_active")
        .eq("profile_id", profileId),
      supabase
        .from("social_links")
        .select("id, is_active")
        .eq("profile_id", profileId),
      supabase
        .from("payment_methods")
        .select("id, is_active")
        .eq("profile_id", profileId),
      supabase
        .from("cloudinary_pending_deletions")
        .select("id")
        .eq("profile_id", profileId),
    ]);

  if (servicesRes.error) throw new Error(servicesRes.error.message);
  if (galleryRes.error) throw new Error(galleryRes.error.message);
  if (socialRes.error) throw new Error(socialRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);
  if (pendingRes.error) throw new Error(pendingRes.error.message);

  const services = (servicesRes.data ?? []) as Array<{
    id: string;
    is_active: boolean;
    service_variants: Array<{ id: string; is_active: boolean }>;
  }>;

  const variants = services.flatMap((s) => s.service_variants ?? []);
  const gallery = galleryRes.data ?? [];
  const social = socialRes.data ?? [];
  const payments = paymentsRes.data ?? [];

  const visitStats: VisitorStatsSummary = await getVisitStats();

  return {
    activeServicesCount: services.filter((s) => s.is_active).length,
    totalServicesCount: services.length,
    totalVariantsCount: variants.length,
    activeVariantsCount: variants.filter((v) => v.is_active).length,
    galleryCount: gallery.length,
    activeGalleryCount: gallery.filter((g) => g.is_active).length,
    activeSocialLinksCount: social.filter((s) => s.is_active).length,
    activePaymentMethodsCount: payments.filter((p) => p.is_active).length,
    pendingCleanupsCount: (pendingRes.data ?? []).length,
    ...visitStats,
  };
}

export async function listPendingDeletions(
  profileId: string,
): Promise<CloudinaryPendingDeletion[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("cloudinary_pending_deletions")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as CloudinaryPendingDeletion[];
}

export async function retryPendingDeletion(id: string): Promise<void> {
  await deleteCloudinaryResource("pending_cleanup", id);
}
