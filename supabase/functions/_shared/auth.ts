import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export interface AuthContext {
  user: User;
  profileId: string;
  supabaseAdmin: SupabaseClient;
  supabaseUser: SupabaseClient;
}

export async function requireOwnerAuth(
  req: Request,
): Promise<{ ok: true; context: AuthContext } | { ok: false; status: number; error: string }> {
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
    return {
      ok: false,
      status: 401,
      error: "Token de autenticación requerido.",
    };
  }

  const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: authHeader },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabaseUser.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Sesión inválida o expirada.",
    };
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
    context: {
      user,
      profileId: profile.id,
      supabaseAdmin,
      supabaseUser,
    },
  };
}
