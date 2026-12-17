import { requireSupabaseClient } from "@/lib/supabase/client";
import { validateImageFile } from "./urls";

export type CloudinaryFolder =
  | "model-profile"
  | "gallery"
  | "services"
  | "payment-qr";

export type DeleteResourceType =
  | "profile_avatar"
  | "gallery"
  | "service_image"
  | "payment_qr"
  | "pending_cleanup";

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
}

interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  uploadUrl: string;
}

export interface DeleteResult {
  recordId: string;
  resourceType: DeleteResourceType;
  ok: boolean;
  cloudinaryDeleted: boolean;
  dbUpdated: boolean;
  error?: string;
}

export interface BatchDeleteResult {
  total: number;
  succeeded: number;
  failed: number;
  results: DeleteResult[];
}

export async function uploadImageToCloudinary(
  file: File,
  folder: CloudinaryFolder,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const supabase = requireSupabaseClient();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión para subir imágenes.");
  }

  onProgress?.(5);

  const { data: signed, error: signError } =
    await supabase.functions.invoke<SignedUploadPayload>("cloudinary-upload", {
      body: {
        folder,
        mimeType: file.type,
        fileSize: file.size,
      },
    });

  if (signError || !signed) {
    throw new Error(
      signError?.message ?? "No se pudo obtener la firma de subida desde Supabase.",
    );
  }

  onProgress?.(15);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  formData.append("folder", signed.folder);
  formData.append("allowed_formats", signed.allowedFormats);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", signed.uploadUrl, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = 15 + Math.round((event.loaded / event.total) * 85);
        onProgress(Math.min(pct, 99));
      }
    };

    xhr.onload = () => {
      try {
        const response = JSON.parse(xhr.responseText) as {
          secure_url?: string;
          public_id?: string;
          width?: number;
          height?: number;
          error?: { message?: string };
        };

        if (xhr.status >= 200 && xhr.status < 300 && response.secure_url && response.public_id) {
          onProgress?.(100);
          resolve({
            secure_url: response.secure_url,
            public_id: response.public_id,
            width: response.width,
            height: response.height,
          });
          return;
        }

        reject(
          new Error(
            response.error?.message ??
              `Error al subir la imagen a Cloudinary (HTTP ${xhr.status}).`,
          ),
        );
      } catch {
        reject(new Error("Respuesta inválida recibida desde Cloudinary."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Error de red durante la subida a Cloudinary."));
    };

    xhr.send(formData);
  });
}

export async function deleteCloudinaryResource(
  resourceType: DeleteResourceType,
  recordId: string,
): Promise<DeleteResult> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke<DeleteResult>(
    "cloudinary-delete",
    {
      body: { resourceType, recordId },
    },
  );

  if (error) {
    throw new Error(error.message || "Error al eliminar la imagen.");
  }
  if (!data || !data.ok) {
    throw new Error(data?.error || "No se pudo eliminar la imagen de Cloudinary.");
  }
  return data;
}

export async function deleteCloudinaryBatch(
  items: Array<{ resourceType: DeleteResourceType; recordId: string }>,
): Promise<BatchDeleteResult> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke<BatchDeleteResult>(
    "cloudinary-delete-batch",
    {
      body: { items },
    },
  );

  if (error || !data) {
    throw new Error(
      error?.message || "No se pudo ejecutar la eliminación múltiple.",
    );
  }
  return data;
}

/**
 * Registra un public_id antiguo en cloudinary_pending_deletions e intenta
 * eliminarlo de forma inmediata. Si falla Cloudinary, queda guardado para reintento.
 */
export async function queueAndDeleteReplacedAsset(
  profileId: string,
  oldPublicId: string,
  resourceType: string,
): Promise<{ cleaned: boolean; error?: string }> {
  const supabase = requireSupabaseClient();
  const { data: pendingRow, error: insertError } = await supabase
    .from("cloudinary_pending_deletions")
    .insert({
      profile_id: profileId,
      public_id: oldPublicId,
      resource_type: resourceType,
    })
    .select("id")
    .single();

  if (insertError || !pendingRow) {
    return {
      cleaned: false,
      error: insertError?.message ?? "No se pudo registrar la limpieza pendiente.",
    };
  }

  try {
    await deleteCloudinaryResource("pending_cleanup", pendingRow.id);
    return { cleaned: true };
  } catch (err) {
    return {
      cleaned: false,
      error: err instanceof Error ? err.message : "Error al limpiar imagen previa.",
    };
  }
}
