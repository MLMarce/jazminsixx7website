import { requireSupabaseClient } from "@/lib/supabase/client";
import {
  deleteCloudinaryResource,
  queueAndDeleteReplacedAsset,
  uploadImageToCloudinary,
} from "@/lib/cloudinary/upload";
import type {
  Service,
  ServiceVariant,
  ServiceWithVariants,
} from "@/types/database";

export async function listOwnerServices(
  profileId: string,
): Promise<ServiceWithVariants[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("services")
    .select("*, service_variants(*)")
    .eq("profile_id", profileId)
    .order("is_popular", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  return ((data ?? []) as ServiceWithVariants[]).map((s) => ({
    ...s,
    service_variants: [...(s.service_variants ?? [])].sort(
      (a, b) =>
        a.sort_order - b.sort_order || Number(a.price_usd) - Number(b.price_usd),
    ),
  }));
}

export async function createService(
  profileId: string,
  payload: {
    title: string;
    description: string;
    is_popular: boolean;
    is_active: boolean;
    sort_order: number;
  },
): Promise<Service> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("services")
    .insert({
      profile_id: profileId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      is_popular: payload.is_popular,
      is_active: payload.is_active,
      sort_order: payload.sort_order,
    })
    .select("*")
    .single<Service>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateService(
  serviceId: string,
  payload: Partial<{
    title: string;
    description: string;
    is_popular: boolean;
    is_active: boolean;
    sort_order: number;
  }>,
): Promise<Service> {
  const supabase = requireSupabaseClient();
  const updateBody: Record<string, unknown> = {};
  if (payload.title !== undefined) updateBody.title = payload.title.trim();
  if (payload.description !== undefined)
    updateBody.description = payload.description.trim();
  if (payload.is_popular !== undefined)
    updateBody.is_popular = payload.is_popular;
  if (payload.is_active !== undefined) updateBody.is_active = payload.is_active;
  if (payload.sort_order !== undefined)
    updateBody.sort_order = payload.sort_order;

  const { data, error } = await supabase
    .from("services")
    .update(updateBody)
    .eq("id", serviceId)
    .select("*")
    .single<Service>();

  if (error) throw new Error(error.message);
  return data;
}

export async function replaceServiceImage(
  service: Service,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ service: Service; cleanupWarning?: string }> {
  const oldPublicId = service.image_public_id;
  const uploaded = await uploadImageToCloudinary(file, "services", onProgress);

  const supabase = requireSupabaseClient();
  const { data: updated, error } = await supabase
    .from("services")
    .update({
      image_url: uploaded.secure_url,
      image_public_id: uploaded.public_id,
    })
    .eq("id", service.id)
    .select("*")
    .single<Service>();

  if (error || !updated) {
    throw new Error(
      error?.message ?? "No se pudo asociar la imagen al servicio.",
    );
  }

  let cleanupWarning: string | undefined;
  if (oldPublicId && oldPublicId !== uploaded.public_id) {
    const cleanup = await queueAndDeleteReplacedAsset(
      service.profile_id,
      oldPublicId,
      "service_image",
    );
    if (!cleanup.cleaned) {
      cleanupWarning =
        "Imagen actualizada, pero la imagen anterior quedó pendiente de limpieza.";
    }
  }

  return { service: updated, cleanupWarning };
}

export async function removeServiceImage(serviceId: string): Promise<void> {
  await deleteCloudinaryResource("service_image", serviceId);
}

export async function deleteService(service: Service): Promise<void> {
  if (service.image_public_id) {
    await deleteCloudinaryResource("service_image", service.id);
  }
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", service.id);

  if (error) throw new Error(error.message);
}

export async function createServiceVariant(
  serviceId: string,
  payload: {
    name: string;
    duration: string | null;
    price_usd: number;
    price_ars: number;
    currency: string;
    is_active: boolean;
    sort_order: number;
  },
): Promise<ServiceVariant> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("service_variants")
    .insert({
      service_id: serviceId,
      name: payload.name.trim(),
      duration: payload.duration?.trim() || null,
      price_usd: Number(payload.price_usd) || 0,
      price_ars: Number(payload.price_ars) || 0,
      currency: payload.currency.trim().toUpperCase(),
      is_active: payload.is_active,
      sort_order: payload.sort_order,
    })
    .select("*")
    .single<ServiceVariant>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateServiceVariant(
  variantId: string,
  payload: Partial<{
    name: string;
    duration: string | null;
    price_usd: number;
    price_ars: number;
    currency: string;
    is_active: boolean;
    sort_order: number;
  }>,
): Promise<ServiceVariant> {
  const supabase = requireSupabaseClient();
  const updateBody: Record<string, unknown> = {};
  if (payload.name !== undefined) updateBody.name = payload.name.trim();
  if (payload.duration !== undefined)
    updateBody.duration = payload.duration?.trim() || null;
  if (payload.price_usd !== undefined)
    updateBody.price_usd = Number(payload.price_usd) || 0;
  if (payload.price_ars !== undefined)
    updateBody.price_ars = Number(payload.price_ars) || 0;
  if (payload.currency !== undefined)
    updateBody.currency = payload.currency.trim().toUpperCase();
  if (payload.is_active !== undefined) updateBody.is_active = payload.is_active;
  if (payload.sort_order !== undefined)
    updateBody.sort_order = payload.sort_order;

  const { data, error } = await supabase
    .from("service_variants")
    .update(updateBody)
    .eq("id", variantId)
    .select("*")
    .single<ServiceVariant>();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteServiceVariant(variantId: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from("service_variants")
    .delete()
    .eq("id", variantId);

  if (error) throw new Error(error.message);
}
