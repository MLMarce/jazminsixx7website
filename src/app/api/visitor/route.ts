import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function detectCountryFromHeaders(headers: Headers): { code: string; name: string } {
  const code =
    headers.get("x-nf-geo-country") || // Netlify
    headers.get("x-nf-geo-country-code") || // Netlify alt
    headers.get("x-vercel-ip-country") || // Vercel
    headers.get("cf-ipcountry") || // Cloudflare
    headers.get("x-country") || // Genérico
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

async function detectCountryByIP(ip: string | null): Promise<{ code: string; name: string }> {
  if (!ip) return { code: "XX", name: "Desconocido" };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`https://ipapi.co/${ip}/json/`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const json = await res.json();
      if (json.country_code) {
        return { code: json.country_code, name: json.country_name || json.country_code };
      }
    }
  } catch {
    // ignore, fallback a XX
  }
  return { code: "XX", name: "Desconocido" };
}

export async function POST(req: Request): Promise<Response> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { ok: false, error: "Supabase no configurado en el servidor" },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const headers = req.headers;
    const { code: headerCode, name: headerName } = detectCountryFromHeaders(headers);

    const ip =
      headers.get("x-real-ip") ||
      headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headers.get("x-vercel-ip") ||
      headers.get("cf-connecting-ip") ||
      null;
    const userAgent = headers.get("user-agent") || null;

    let finalCode = headerCode;
    let finalName = headerName;

    if (finalCode === "XX" && ip) {
      const byIP = await detectCountryByIP(ip);
      if (byIP.code !== "XX") {
        finalCode = byIP.code;
        finalName = byIP.name;
      }
    }

    const currency = finalCode === "AR" ? "ARS" : "USD";

    // Resolver perfil activo
    let profileId: string | null = null;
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
      country_code: finalCode,
      country_name: finalName,
      currency,
      ip_address: ip,
      user_agent: userAgent,
      path: "/",
      session_id: null,
    });

    if (error) {
      console.error("[visitor] supabase insert error:", error);
      return NextResponse.json(
        { ok: false, error: error.message ?? "Error inserting visit" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      countryCode: finalCode,
      countryName: finalName,
      currency,
    });
  } catch (err) {
    console.error("[visitor] error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
