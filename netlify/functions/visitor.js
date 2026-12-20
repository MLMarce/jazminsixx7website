const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let supabase = null;
if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
} else {
  console.error("[visitor function] Faltan variables de entorno de Supabase");
}

function detectCountryFromHeaders(headers) {
  const h = headers || {};
  const code =
    h["x-nf-geo-country"] ||
    h["x-nf-geo-country-code"] ||
    h["x-vercel-ip-country"] ||
    h["cf-ipcountry"] ||
    h["x-country"] ||
    h["x-geo-country"] ||
    "XX";

  const name =
    h["x-nf-geo-country-name"] ||
    h["x-vercel-ip-country-name"] ||
    h["cf-ipcountry-name"] ||
    h["x-country-name"] ||
    (code === "AR" ? "Argentina" : "Desconocido");

  return { code, name };
}

exports.handler = async function (event) {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok: false, error: "Method not allowed" }),
      };
    }

    if (!supabase) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ok: false,
          error: "Supabase no configurado en Netlify",
        }),
      };
    }

    const { code, name } = detectCountryFromHeaders(event.headers);
    const currency = code === "AR" ? "ARS" : "USD";

    const headers = event.headers || {};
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
      profileId = profile ? profile.id : null;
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
      body: JSON.stringify({
        ok: true,
        countryCode: code,
        countryName: name,
        currency,
      }),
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
};
