import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { requireOwnerAuth } from "../_shared/auth.ts";
import {
  ALLOWED_FORMATS_STRING,
  ALLOWED_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  getCloudinaryConfig,
  isAllowedFolder,
  signCloudinaryParams,
} from "../_shared/cloudinary.ts";

interface UploadRequestBody {
  folder?: string;
  mimeType?: string;
  fileSize?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método no permitido." }, 405);
  }

  const auth = await requireOwnerAuth(req);
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  const cloudinary = getCloudinaryConfig();
  if (!cloudinary) {
    return jsonResponse(
      { error: "Credenciales de Cloudinary no configuradas en Supabase Secrets." },
      500,
    );
  }

  let body: UploadRequestBody;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Cuerpo JSON inválido." }, 400);
  }

  const folder = body.folder?.trim() ?? "";
  if (!isAllowedFolder(folder)) {
    return jsonResponse(
      { error: "Carpeta de destino no autorizada." },
      400,
    );
  }

  const mimeType = body.mimeType?.trim().toLowerCase() ?? "";
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return jsonResponse(
      { error: "Formato no permitido. Usá JPG, PNG, WEBP o AVIF." },
      400,
    );
  }

  const fileSize = Number(body.fileSize ?? 0);
  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_IMAGE_SIZE_BYTES) {
    return jsonResponse(
      { error: "El tamaño de la imagen debe ser mayor a 0 y menor o igual a 10 MB." },
      400,
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = {
    allowed_formats: ALLOWED_FORMATS_STRING,
    folder,
    timestamp,
  };

  const signature = await signCloudinaryParams(paramsToSign, cloudinary.apiSecret);

  return jsonResponse({
    cloudName: cloudinary.cloudName,
    apiKey: cloudinary.apiKey,
    timestamp,
    signature,
    folder,
    allowedFormats: ALLOWED_FORMATS_STRING,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`,
  });
});
