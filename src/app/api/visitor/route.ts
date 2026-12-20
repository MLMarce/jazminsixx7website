import { NextResponse } from "next/server";
import { registerVisit } from "@/lib/services/visits";

/**
 * Detecta el país del visitante a partir de los headers que inyectan los
 * proveedores de hosting (Netlify, Vercel, Cloudflare) u otros proxies.
 */
function detectCountry(headers: Headers): {
  code: string;
  name: string;
} {
  const code =
    headers.get("x-nf-geo-country") || // Netlify
    headers.get("x-vercel-ip-country") || // Vercel
    headers.get("cf-ipcountry") || // Cloudflare
    headers.get("x-country") ||
    "XX";

  const name =
    headers.get("x-nf-geo-country-name") ||
    headers.get("x-vercel-ip-country-name") ||
    headers.get("cf-ipcountry-name") ||
    (code === "AR" ? "Argentina" : "Desconocido");

  return { code, name };
}

export async function POST(req: Request): Promise<Response> {
  try {
    const headers = req.headers;
    const { code, name } = detectCountry(headers);
    const currency = code === "AR" ? "ARS" : "USD";

    const ip =
      headers.get("x-real-ip") ||
      headers.get("x-forwarded-for") ||
      headers.get("x-vercel-ip") ||
      null;
    const userAgent = headers.get("user-agent") || null;

    await registerVisit({
      countryCode: code,
      countryName: name,
      currency,
      ipAddress: ip,
      userAgent: userAgent,
      path: "/",
    });

    return NextResponse.json({
      ok: true,
      countryCode: code,
      countryName: name,
      currency,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
