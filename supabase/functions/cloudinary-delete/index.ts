import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { requireOwnerAuth } from "../_shared/auth.ts";
import { getCloudinaryConfig } from "../_shared/cloudinary.ts";
import {
  processSingleDeletion,
  type DeleteItemRequest,
} from "../_shared/delete-service.ts";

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

  let body: Partial<DeleteItemRequest>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Cuerpo JSON inválido." }, 400);
  }

  if (!body.resourceType || !body.recordId) {
    return jsonResponse(
      { error: "Los campos resourceType y recordId son obligatorios." },
      400,
    );
  }

  const outcome = await processSingleDeletion(auth.context, cloudinary, {
    resourceType: body.resourceType,
    recordId: body.recordId,
  });

  if (!outcome.ok) {
    return jsonResponse(outcome, outcome.cloudinaryDeleted ? 500 : 400);
  }

  return jsonResponse(outcome, 200);
});
