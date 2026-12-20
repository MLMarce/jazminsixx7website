import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Faltan variables de entorno de Supabase");
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

function detectCountryFromHeaders(headers) {
  const code =
    headers.get("x-nf-geo-country") ||
    headers.get("x-nf-geo-country-code") ||
    headers.get("x-vercel-ip-country") ||
    headers.get("cf-ipcountry") ||
    headers.get("x-country") ||
    headers.get("x-geo-country") ||
    "XX";

  const name =
    headers.get("x-nf-geo-country-name") ||
    headers.get("x-vercel-ip-country-name") ||
    headers.get("cf-ipcountry-name") ||
    headers.get("x-country-name") ||
    (code === "AR" ? "Argentina" : "Desconocido");

  return { code, name };
}

export default async function handler(event) {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        body: JSON.stringify({ ok: false, error: "Method not allowed" }),
      };
    }

    const headers = event.headers || {};
    const { code, name } = detectCountryFromHeaders(headers);
    const currency = code === "AR" ? "ARS" : "USD";

    const ip =
      headers["x-real-ip"] ||
      (headers["x-forwarded-for"] &&
        headers["x-forwarded-for"].split(",")[0].trim()) ||
      headers["x-vercel-ip"] ||
      headers["cf-connecting-ip"] ||
      null;
    const userAgent = headers["user-agent"] || null;

    // Resolver perfil activo
    let profileId = null;
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      profileId = profile?.id ?? null;
    } catch {
      // seguir con null
    }

    const { error } = await supabase.from("visitor_stats").insert({
      profile_id: profileId,
      country_code: code,
      country_name: name,
      currency,
      ip_address: ip,
      user_agent: userAgent,
      path: "/",
      session_id: null,
    });

    if (error) throw error;

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, countryCode: code, countryName: name, currency }),
    };
  } catch (err) {
    console.error("[visitor function] error:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      }),
    };
  }
}
