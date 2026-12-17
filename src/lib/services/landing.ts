import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  GalleryItem,
  PaymentMethodWithImages,
  Profile,
  PublicLandingData,
  ServiceWithVariants,
  SiteSettings,
  SocialLink,
} from "@/types/database";

export async function fetchPublicLandingData(): Promise<PublicLandingData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      profile: null,
      services: [],
      gallery: [],
      socialLinks: [],
      paymentMethods: [],
      siteSettings: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle<Profile>();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!profile) {
    return {
      profile: null,
      services: [],
      gallery: [],
      socialLinks: [],
      paymentMethods: [],
      siteSettings: null,
    };
  }

  const [servicesRes, galleryRes, socialRes, paymentsRes, settingsRes] =
    await Promise.all([
      supabase
        .from("services")
        .select("*, service_variants(*)")
        .eq("profile_id", profile.id)
        .eq("is_active", true)
        .order("is_popular", { ascending: false })
        .order("sort_order", { ascending: true }),
      supabase
        .from("gallery")
        .select("*")
        .eq("profile_id", profile.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("social_links")
        .select("*")
        .eq("profile_id", profile.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("payment_methods")
        .select("*, payment_method_images(*)")
        .eq("profile_id", profile.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("site_settings")
        .select("*")
        .eq("profile_id", profile.id)
        .maybeSingle<SiteSettings>(),
    ]);

  if (servicesRes.error) throw new Error(servicesRes.error.message);
  if (galleryRes.error) throw new Error(galleryRes.error.message);
  if (socialRes.error) throw new Error(socialRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);
  if (settingsRes.error) throw new Error(settingsRes.error.message);

  return {
    profile,
    services: (servicesRes.data ?? []) as ServiceWithVariants[],
    gallery: (galleryRes.data ?? []) as GalleryItem[],
    socialLinks: (socialRes.data ?? []) as SocialLink[],
    paymentMethods: (paymentsRes.data ?? []) as PaymentMethodWithImages[],
    siteSettings: settingsRes.data ?? null,
  };
}
