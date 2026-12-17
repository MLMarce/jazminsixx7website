import { requireSupabaseClient } from "@/lib/supabase/client";
import {
  deleteCloudinaryResource,
  queueAndDeleteReplacedAsset,
  uploadImageToCloudinary,
} from "@/lib/cloudinary/upload";
import type {
  PaymentConfiguration,
  PaymentMethod,
  PaymentMethodImage,
  PaymentMethodType,
  PaymentMethodWithImages,
} from "@/types/database";

export async function listOwnerPaymentMethods(
  profileId: string,
): Promise<PaymentMethodWithImages[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("payment_methods")
    .select("*, payment_method_images(*)")
    .eq("profile_id", profileId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as PaymentMethodWithImages[];
}

export async function createPaymentMethod(
  profileId: string,
  payload: {
    type: PaymentMethodType;
    label: string;
    is_active: boolean;
    sort_order: number;
    configuration: PaymentConfiguration;
  },
): Promise<PaymentMethod> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from("payment_methods")
    .insert({
      profile_id: profileId,
      type: payload.type,
      label: payload.label.trim(),
      is_active: payload.is_active,
      sort_order: payload.sort_order,
      configuration: payload.configuration,
    })
    .select("*")
    .single<PaymentMethod>();

  if (error) throw new Error(error.message);
  return data;
}

export async function updatePaymentMethod(
  id: string,
  payload: Partial<{
    label: string;
    is_active: boolean;
    sort_order: number;
    configuration: PaymentConfiguration;
  }>,
): Promise<PaymentMethod> {
  const supabase = requireSupabaseClient();
  const updateBody: Record<string, unknown> = {};
  if (payload.label !== undefined) updateBody.label = payload.label.trim();
  if (payload.is_active !== undefined) updateBody.is_active = payload.is_active;
  if (payload.sort_order !== undefined)
    updateBody.sort_order = payload.sort_order;
  if (payload.configuration !== undefined)
    updateBody.configuration = payload.configuration;

  const { data, error } = await supabase
    .from("payment_methods")
    .update(updateBody)
    .eq("id", id)
    .select("*")
    .single<PaymentMethod>();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Reemplaza o agrega una imagen QR para un método de pago (ej. billetera crypto).
 */
export async function upsertPaymentMethodQr(
  profileId: string,
  method: PaymentMethodWithImages,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ image: PaymentMethodImage; cleanupWarning?: string }> {
  const existing = method.payment_method_images?.[0] ?? null;
  const uploaded = await uploadImageToCloudinary(file, "payment-qr", onProgress);

  const supabase = requireSupabaseClient();
  let saved: PaymentMethodImage | null = null;

  if (existing) {
    const { data, error } = await supabase
      .from("payment_method_images")
      .update({
        image_url: uploaded.secure_url,
        public_id: uploaded.public_id,
      })
      .eq("id", existing.id)
      .select("*")
      .single<PaymentMethodImage>();

    if (error || !data) {
      throw new Error(error?.message ?? "No se pudo actualizar el QR.");
    }
    saved = data;

    if (existing.public_id && existing.public_id !== uploaded.public_id) {
      const cleanup = await queueAndDeleteReplacedAsset(
        profileId,
        existing.public_id,
        "payment_qr",
      );
      if (!cleanup.cleaned) {
        return {
          image: saved,
          cleanupWarning:
            "El nuevo QR se guardó, pero el anterior quedó pendiente de limpieza.",
        };
      }
    }
  } else {
    const { data, error } = await supabase
      .from("payment_method_images")
      .insert({
        payment_method_id: method.id,
        image_url: uploaded.secure_url,
        public_id: uploaded.public_id,
      })
      .select("*")
      .single<PaymentMethodImage>();

    if (error || !data) {
      throw new Error(error?.message ?? "No se pudo guardar la imagen QR.");
    }
    saved = data;
  }

  return { image: saved };
}

export async function removePaymentMethodQr(qrImageId: string): Promise<void> {
  await deleteCloudinaryResource("payment_qr", qrImageId);
}

export async function deletePaymentMethod(
  method: PaymentMethodWithImages,
): Promise<void> {
  for (const img of method.payment_method_images ?? []) {
    await deleteCloudinaryResource("payment_qr", img.id);
  }
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from("payment_methods")
    .delete()
    .eq("id", method.id);

  if (error) throw new Error(error.message);
}
