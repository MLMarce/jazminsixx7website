import { requireSupabaseClient } from "@/lib/supabase/client";
import {
  deleteCloudinaryBatch,
  deleteCloudinaryResource,
  uploadImageToCloudinary,
} from "@/lib/cloudinary/upload";
import type { GalleryItem } from "@/types/database";

export async function listOwnerGallery(
  profileId: string,
): Promise<GalleryItem[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .eq("profile_id", profileId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as GalleryItem[];
}

export async function uploadGalleryPhoto(
  profileId: string,
  file: File,
  metadata: {
    category?: string;
    alt_text?: string;
    sort_order: number;
  },
  onProgress?: (percent: number) => void,
): Promise<GalleryItem> {
  const uploaded = await uploadImageToCloudinary(file, "gallery", onProgress);

  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("gallery")
    .insert({
      profile_id: profileId,
      image_url: uploaded.secure_url,
      public_id: uploaded.public_id,
      category: metadata.category?.trim() || null,
      alt_text:
        metadata.alt_text?.trim() || file.name.replace(/\.[^/.]+$/, ""),
      sort_order: metadata.sort_order,
      is_active: true,
    })
    .select("*")
    .single<GalleryItem>();

  if (error || !data) {
    throw new Error(
      error?.message ?? "La imagen se subió pero no pudo registrarse en la galería.",
    );
  }
  return data;
}

export async function updateGalleryItem(
  itemId: string,
  payload: Partial<{
    category: string | null;
    alt_text: string | null;
    is_active: boolean;
    is_cover: boolean;
    sort_order: number;
  }>,
): Promise<GalleryItem> {
  const supabase = requireSupabaseClient();
  const updateBody: Record<string, unknown> = {};
  if (payload.category !== undefined)
    updateBody.category = payload.category?.trim() || null;
  if (payload.alt_text !== undefined)
    updateBody.alt_text = payload.alt_text?.trim() || null;
  if (payload.is_active !== undefined) updateBody.is_active = payload.is_active;
  if (payload.is_cover !== undefined) updateBody.is_cover = payload.is_cover;
  if (payload.sort_order !== undefined)
    updateBody.sort_order = payload.sort_order;

  const { data, error } = await supabase
    .from("gallery")
    .update(updateBody)
    .eq("id", itemId)
    .select("*")
    .single<GalleryItem>();

  if (error) throw new Error(error.message);
  return data;
}

export async function setGalleryCover(
  profileId: string,
  itemId: string,
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error: resetError } = await supabase
    .from("gallery")
    .update({ is_cover: false })
    .eq("profile_id", profileId);

  if (resetError) throw new Error(resetError.message);

  const { error } = await supabase
    .from("gallery")
    .update({ is_cover: true })
    .eq("id", itemId)
    .eq("profile_id", profileId);

  if (error) throw new Error(error.message);
}

export async function reorderGalleryItems(
  items: Array<{ id: string; sort_order: number }>,
): Promise<void> {
  const supabase = requireSupabaseClient();
  await Promise.all(
    items.map(async (item) => {
      const { error } = await supabase
        .from("gallery")
        .update({ sort_order: item.sort_order })
        .eq("id", item.id);
      if (error) throw new Error(error.message);
    }),
  );
}

export async function deleteGalleryItem(itemId: string): Promise<void> {
  await deleteCloudinaryResource("gallery", itemId);
}

export async function deleteGalleryItemsBatch(itemIds: string[]) {
  return deleteCloudinaryBatch(
    itemIds.map((id) => ({ resourceType: "gallery" as const, recordId: id })),
  );
}
