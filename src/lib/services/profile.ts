import { requireSupabaseClient } from "@/lib/supabase/client";
import {
  deleteCloudinaryResource,
  queueAndDeleteReplacedAsset,
  uploadImageToCloudinary,
} from "@/lib/cloudinary/upload";
import type { Profile } from "@/types/database";

export async function getOwnerProfile(userId?: string): Promise<Profile | null> {
  const supabase = requireSupabaseClient();
  let resolvedUserId = userId;

  if (!resolvedUserId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    resolvedUserId = user?.id;
  }

  if (!resolvedUserId) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", resolvedUserId)
    .maybeSingle<Profile>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateOwnerProfile(
  profileId: string,
  payload: {
    name: string;
    description: string;
    availability_text: string;
    is_available: boolean;
    is_active: boolean;
  },
): Promise<Profile> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      name: payload.name.trim(),
      description: payload.description.trim(),
      availability_text: payload.availability_text.trim() || "Disponible",
      is_available: payload.is_available,
      is_active: payload.is_active,
    })
    .eq("id", profileId)
    .select("*")
    .single<Profile>();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Reemplazo seguro de avatar:
 * 1. Sube la nueva imagen a Cloudinary.
 * 2. Actualiza el perfil en PostgreSQL con la nueva URL y public_id.
 * 3. Si existía una imagen anterior, registra limpieza y la elimina en Cloudinary.
 */
export async function replaceProfileAvatar(
  profile: Profile,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ profile: Profile; cleanupWarning?: string }> {
  const oldPublicId = profile.avatar_public_id;
  const uploaded = await uploadImageToCloudinary(file, "model-profile", onProgress);

  const supabase = requireSupabaseClient();
  const { data: updated, error } = await supabase
    .from("profiles")
    .update({
      avatar_url: uploaded.secure_url,
      avatar_public_id: uploaded.public_id,
    })
    .eq("id", profile.id)
    .select("*")
    .single<Profile>();

  if (error || !updated) {
    throw new Error(
      error?.message ?? "La imagen se subió pero no pudo guardarse en el perfil.",
    );
  }

  let cleanupWarning: string | undefined;
  if (oldPublicId && oldPublicId !== uploaded.public_id) {
    const cleanup = await queueAndDeleteReplacedAsset(
      profile.id,
      oldPublicId,
      "profile_avatar",
    );
    if (!cleanup.cleaned) {
      cleanupWarning =
        "El nuevo avatar se guardó, pero la imagen anterior quedó pendiente de limpieza.";
    }
  }

  return { profile: updated, cleanupWarning };
}

export async function removeProfileAvatar(profileId: string): Promise<void> {
  await deleteCloudinaryResource("profile_avatar", profileId);
}
