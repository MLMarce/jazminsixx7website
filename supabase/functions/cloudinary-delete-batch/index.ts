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

const MAX_BATCH_SIZE = 25;

type DeleteResourceType =
  | "profile_avatar"
  | "gallery"
  | "service_image"
  | "payment_qr"
  | "pending_cleanup";

interface DeleteItemRequest {
  resourceType: DeleteResourceType;
  recordId: string;
}

interface DeleteItemOutcome {
  recordId: string;
  resourceType: DeleteResourceType;
  ok: boolean;
  cloudinaryDeleted: boolean;
  dbUpdated: boolean;
  error?: string;
}

interface BatchRequestBody {
  items?: DeleteItemRequest[];
}

interface AuthContext {
  user: User;
  profileId: string;
  supabaseAdmin: SupabaseClient;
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

function isAuthorizedPublicId(publicId: string): boolean {
  if (!publicId || publicId.includes("..") || publicId.startsWith("/")) {
    return false;
  }
  return ALLOWED_FOLDERS.some((folder) => publicId.startsWith(`${folder}/`));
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

async function destroyCloudinaryAsset(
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
  const signature = await signCloudinaryParams(
    { invalidate: "true", public_id: publicId, timestamp },
    config.apiSecret,
  );

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("timestamp", String(timestamp));
  form.append("api_key", config.apiKey);
  form.append("signature", signature);
  form.append("invalidate", "true");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
    { method: "POST", body: form },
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

async function requireOwnerAuth(
  req: Request,
): Promise<
  { ok: true; context: AuthContext } | { ok: false; status: number; error: string }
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

  return {
    ok: true,
    context: { user, profileId: profile.id, supabaseAdmin },
  };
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
    if (error || !data) return { ok: false, error: "Perfil no encontrado." };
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

async function processSingleDeletion(
  auth: AuthContext,
  cloudinary: { cloudName: string; apiKey: string; apiSecret: string },
  item: DeleteItemRequest,
): Promise<DeleteItemOutcome> {
  const resolved = await resolveAssetForOwner(auth, item.resourceType, item.recordId);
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

  let body: BatchRequestBody;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Cuerpo JSON inválido." }, 400);
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return jsonResponse({ error: "Debés enviar al menos un elemento." }, 400);
  }

  if (items.length > MAX_BATCH_SIZE) {
    return jsonResponse(
      { error: `El máximo permitido por lote es de ${MAX_BATCH_SIZE} elementos.` },
      400,
    );
  }

  const results: DeleteItemOutcome[] = [];
  for (const item of items) {
    if (!item?.resourceType || !item?.recordId) {
      results.push({
        recordId: item?.recordId ?? "",
        resourceType: item?.resourceType ?? "gallery",
        ok: false,
        cloudinaryDeleted: false,
        dbUpdated: false,
        error: "Elemento inválido en el lote.",
      });
      continue;
    }

    const outcome = await processSingleDeletion(
      auth.context,
      { cloudName, apiKey, apiSecret },
      item,
    );
    results.push(outcome);
  }

  const succeeded = results.filter((r) => r.ok).length;
  const failed = results.length - succeeded;

  return jsonResponse({
    total: results.length,
    succeeded,
    failed,
    results,
  });
});
