import {
  createClient,
  type SupabaseClient,
  type User,
} from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ALLOWED_FOLDERS = [
  "model-profile",
  "gallery",
  "services",
  "payment-qr",
] as const;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

const ALLOWED_FORMATS_STRING = "jpg,jpeg,png,webp,avif";
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

interface UploadRequestBody {
  folder?: string;
  mimeType?: string;
  fileSize?: number;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

async function requireOwnerAuth(
  req: Request,
): Promise<
  | { ok: true; user: User; profileId: string; supabaseAdmin: SupabaseClient }
  | { ok: false; status: number; error: string }
> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    return {
      ok: false,
      status: 500,
      error: "Faltan variables de entorno internas de Supabase.",
    };
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Token de autenticación requerido." };
  }

  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: userError,
  } = await supabaseUser.auth.getUser();

  if (userError || !user) {
    return { ok: false, status: 401, error: "Sesión inválida o expirada." };
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id, user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 403,
      error: "No tenés permisos de propietario sobre este perfil.",
    };
  }

  return { ok: true, user, profileId: profile.id, supabaseAdmin };
}

async function signCloudinaryParams(
  params: Record<string, string | number | boolean>,
  apiSecret: string,
): Promise<string> {
  const sortedKeys = Object.keys(params).sort();
  const paramString = sortedKeys.map((key) => `${key}=${params[key]}`).join("&");
  const toSign = `${paramString}${apiSecret}`;

  const data = new TextEncoder().encode(toSign);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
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

  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME")?.trim();
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY")?.trim();
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET")?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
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
  if (!(ALLOWED_FOLDERS as readonly string[]).includes(folder)) {
    return jsonResponse({ error: "Carpeta de destino no autorizada." }, 400);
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

  const signature = await signCloudinaryParams(paramsToSign, apiSecret);

  return jsonResponse({
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    allowedFormats: ALLOWED_FORMATS_STRING,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  });
});
