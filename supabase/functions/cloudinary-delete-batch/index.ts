import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { requireOwnerAuth } from "../_shared/auth.ts";
import { getCloudinaryConfig } from "../_shared/cloudinary.ts";
import {
  processSingleDeletion,
  type DeleteItemOutcome,
  type DeleteItemRequest,
} from "../_shared/delete-service.ts";

const MAX_BATCH_SIZE = 25;

interface BatchRequestBody {
  items?: DeleteItemRequest[];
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

    const outcome = await processSingleDeletion(auth.context, cloudinary, item);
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
