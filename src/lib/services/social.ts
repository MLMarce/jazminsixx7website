import { requireSupabaseClient } from "@/lib/supabase/client";
import type { SocialLink } from "@/types/database";

export async function listOwnerSocialLinks(
  profileId: string,
): Promise<SocialLink[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("social_links")
    .select("*")
    .eq("profile_id", profileId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as SocialLink[];
}

export async function createSocialLink(
  profileId: string,
  payload: {
    platform: string;
    label: string | null;
    url: string;
    is_active: boolean;
    sort_order: number;
  },
): Promise<SocialLink> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("social_links")
    .insert({
      profile_id: profileId,
      platform: payload.platform.trim().toLowerCase(),
      label: payload.label?.trim() || null,
      url: payload.url.trim(),
      is_active: payload.is_active,
      sort_order: payload.sort_order,
    })
    .select("*")
    .single<SocialLink>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateSocialLink(
  id: string,
  payload: Partial<{
    platform: string;
    label: string | null;
    url: string;
    is_active: boolean;
    sort_order: number;
  }>,
): Promise<SocialLink> {
  const supabase = requireSupabaseClient();
  const updateBody: Record<string, unknown> = {};
  if (payload.platform !== undefined)
    updateBody.platform = payload.platform.trim().toLowerCase();
  if (payload.label !== undefined)
    updateBody.label = payload.label?.trim() || null;
  if (payload.url !== undefined) updateBody.url = payload.url.trim();
  if (payload.is_active !== undefined) updateBody.is_active = payload.is_active;
  if (payload.sort_order !== undefined)
    updateBody.sort_order = payload.sort_order;

  const { data, error } = await supabase
    .from("social_links")
    .update(updateBody)
    .eq("id", id)
    .select("*")
    .single<SocialLink>();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteSocialLink(id: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from("social_links").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
