export const ALLOWED_FOLDERS = [
  "model-profile",
  "gallery",
  "services",
  "payment-qr",
] as const;

export type AllowedFolder = (typeof ALLOWED_FOLDERS)[number];

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const ALLOWED_FORMATS_STRING = "jpg,jpeg,png,webp,avif";
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function isAllowedFolder(folder: string): folder is AllowedFolder {
  return (ALLOWED_FOLDERS as readonly string[]).includes(folder);
}

export function isAuthorizedPublicId(publicId: string): boolean {
  if (!publicId || publicId.includes("..") || publicId.startsWith("/")) {
    return false;
  }
  return ALLOWED_FOLDERS.some((folder) => publicId.startsWith(`${folder}/`));
}

export function getCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME")?.trim();
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY")?.trim();
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET")?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
}

export async function signCloudinaryParams(
  params: Record<string, string | number | boolean>,
  apiSecret: string,
): Promise<string> {
  const sortedKeys = Object.keys(params).sort();
  const paramString = sortedKeys
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const toSign = `${paramString}${apiSecret}`;

  const data = new TextEncoder().encode(toSign);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function destroyCloudinaryAsset(
  publicId: string,
  config: { cloudName: string; apiKey: string; apiSecret: string },
): Promise<{ ok: true; result: string } | { ok: false; error: string }> {
  if (!isAuthorizedPublicId(publicId)) {
    return {
      ok: false,
      error: `El public_id "${publicId}" no pertenece a una carpeta autorizada.`,
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signParams = {
    invalidate: "true",
    public_id: publicId,
    timestamp,
  };
  const signature = await signCloudinaryParams(signParams, config.apiSecret);

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("timestamp", String(timestamp));
  form.append("api_key", config.apiKey);
  form.append("signature", signature);
  form.append("invalidate", "true");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
    {
      method: "POST",
      body: form,
    },
  );

  let payload: { result?: string; error?: { message?: string } } = {};
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      error: `Respuesta inválida de Cloudinary (HTTP ${response.status}).`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: payload.error?.message ?? `Error Cloudinary HTTP ${response.status}`,
    };
  }

  if (payload.result === "ok" || payload.result === "not found") {
    return { ok: true, result: payload.result };
  }

  return {
    ok: false,
    error: `Cloudinary devolvió un estado inesperado: ${payload.result ?? "desconocido"}`,
  };
}
