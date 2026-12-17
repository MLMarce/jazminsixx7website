import { type AuthContext } from "./auth.ts";
import { destroyCloudinaryAsset } from "./cloudinary.ts";

export type DeleteResourceType =
  | "profile_avatar"
  | "gallery"
  | "service_image"
  | "payment_qr"
  | "pending_cleanup";

export interface DeleteItemRequest {
  resourceType: DeleteResourceType;
  recordId: string;
}

export interface DeleteItemOutcome {
  recordId: string;
  resourceType: DeleteResourceType;
  ok: boolean;
  cloudinaryDeleted: boolean;
  dbUpdated: boolean;
  error?: string;
}

async function resolveAssetForOwner(
  auth: AuthContext,
  resourceType: DeleteResourceType,
  recordId: string,
): Promise<{ ok: true; publicId: string } | { ok: false; error: string }> {
  const { supabaseAdmin, profileId } = auth;

  if (resourceType === "profile_avatar") {
    if (recordId !== profileId) {
      return { ok: false, error: "Perfil no autorizado." };
    }
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, avatar_public_id")
      .eq("id", profileId)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, error: "Perfil no encontrado." };
    }
    if (!data.avatar_public_id) {
      return { ok: false, error: "El perfil no tiene avatar asociado." };
    }
    return { ok: true, publicId: data.avatar_public_id };
  }

  if (resourceType === "gallery") {
    const { data, error } = await supabaseAdmin
      .from("gallery")
      .select("id, profile_id, public_id")
      .eq("id", recordId)
      .eq("profile_id", profileId)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, error: "Fotografía no encontrada o sin permisos." };
    }
    return { ok: true, publicId: data.public_id };
  }

  if (resourceType === "service_image") {
    const { data, error } = await supabaseAdmin
      .from("services")
      .select("id, profile_id, image_public_id")
      .eq("id", recordId)
      .eq("profile_id", profileId)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, error: "Servicio no encontrado o sin permisos." };
    }
    if (!data.image_public_id) {
      return { ok: false, error: "El servicio no tiene imagen asociada." };
    }
    return { ok: true, publicId: data.image_public_id };
  }

  if (resourceType === "payment_qr") {
    const { data, error } = await supabaseAdmin
      .from("payment_method_images")
      .select("id, public_id, payment_methods!inner(profile_id)")
      .eq("id", recordId)
      .eq("payment_methods.profile_id", profileId)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, error: "Imagen QR no encontrada o sin permisos." };
    }
    return { ok: true, publicId: data.public_id };
  }

  if (resourceType === "pending_cleanup") {
    const { data, error } = await supabaseAdmin
      .from("cloudinary_pending_deletions")
      .select("id, profile_id, public_id")
      .eq("id", recordId)
      .eq("profile_id", profileId)
      .maybeSingle();

    if (error || !data) {
      return { ok: false, error: "Registro de limpieza no encontrado." };
    }
    return { ok: true, publicId: data.public_id };
  }

  return { ok: false, error: "Tipo de recurso inválido." };
}

async function applyDbDeletionAfterCloudinary(
  auth: AuthContext,
  resourceType: DeleteResourceType,
  recordId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { supabaseAdmin, profileId } = auth;

  if (resourceType === "profile_avatar") {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ avatar_url: null, avatar_public_id: null })
      .eq("id", profileId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  if (resourceType === "gallery") {
    const { error } = await supabaseAdmin
      .from("gallery")
      .delete()
      .eq("id", recordId)
      .eq("profile_id", profileId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  if (resourceType === "service_image") {
    const { error } = await supabaseAdmin
      .from("services")
      .update({ image_url: null, image_public_id: null })
      .eq("id", recordId)
      .eq("profile_id", profileId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  if (resourceType === "payment_qr") {
    const { error } = await supabaseAdmin
      .from("payment_method_images")
      .delete()
      .eq("id", recordId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  if (resourceType === "pending_cleanup") {
    const { error } = await supabaseAdmin
      .from("cloudinary_pending_deletions")
      .delete()
      .eq("id", recordId)
      .eq("profile_id", profileId);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  return { ok: false, error: "Tipo de recurso no soportado." };
}

export async function processSingleDeletion(
  auth: AuthContext,
  cloudinary: { cloudName: string; apiKey: string; apiSecret: string },
  item: DeleteItemRequest,
): Promise<DeleteItemOutcome> {
  const resolved = await resolveAssetForOwner(
    auth,
    item.resourceType,
    item.recordId,
  );
  if (!resolved.ok) {
    return {
      recordId: item.recordId,
      resourceType: item.resourceType,
      ok: false,
      cloudinaryDeleted: false,
      dbUpdated: false,
      error: resolved.error,
    };
  }

  const destroyRes = await destroyCloudinaryAsset(resolved.publicId, cloudinary);
  if (!destroyRes.ok) {
    if (item.resourceType === "pending_cleanup") {
      const { data: current } = await auth.supabaseAdmin
        .from("cloudinary_pending_deletions")
        .select("attempts")
        .eq("id", item.recordId)
        .maybeSingle();

      await auth.supabaseAdmin
        .from("cloudinary_pending_deletions")
        .update({
          last_error: destroyRes.error,
          attempts: (current?.attempts ?? 1) + 1,
        })
        .eq("id", item.recordId)
        .eq("profile_id", auth.profileId);
    }

    return {
      recordId: item.recordId,
      resourceType: item.resourceType,
      ok: false,
      cloudinaryDeleted: false,
      dbUpdated: false,
      error: destroyRes.error,
    };
  }

  const dbRes = await applyDbDeletionAfterCloudinary(
    auth,
    item.resourceType,
    item.recordId,
  );

  if (!dbRes.ok) {
    return {
      recordId: item.recordId,
      resourceType: item.resourceType,
      ok: false,
      cloudinaryDeleted: true,
      dbUpdated: false,
      error: `Eliminado en Cloudinary pero falló la actualización en Supabase: ${dbRes.error}`,
    };
  }

  return {
    recordId: item.recordId,
    resourceType: item.resourceType,
    ok: true,
    cloudinaryDeleted: true,
    dbUpdated: true,
  };
}
