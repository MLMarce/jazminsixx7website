import { requireSupabaseClient } from "@/lib/supabase/client";
import type {
  VisitorStat,
  VisitorStatsSummary,
} from "@/types/database";

export interface RegisterVisitPayload {
  countryCode: string;
  countryName: string;
  currency: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  path?: string;
  sessionId?: string | null;
}

/**
 * Registra una visita de la landing pública.
 * El profile_id se resuelve automáticamente al perfil activo (sitio de una sola modelo).
 * Si no hay perfil activo, se registra con profile_id nulo (la columna es nullable).
 */
export async function registerVisit(
  payload: RegisterVisitPayload,
): Promise<VisitorStat> {
  const supabase = requireSupabaseClient();

  // Sitio de una sola modelo: tomamos el primer perfil activo para asociar la visita.
  let profileId: string | null = null;
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    profileId = profile?.id ?? null;
  } catch {
    // Si no se puede leer el perfil, seguimos con profile_id nulo.
  }

  const { data, error } = await supabase
    .from("visitor_stats")
    .insert({
      profile_id: profileId,
      country_code: payload.countryCode,
      country_name: payload.countryName,
      currency: payload.currency,
      ip_address: payload.ipAddress ?? null,
      user_agent: payload.userAgent ?? null,
      path: payload.path ?? "/",
      session_id: payload.sessionId ?? null,
    })
    .select("*")
    .single<VisitorStat>();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("No se pudo registrar la visita.");
  return data;
}

/**
 * Devuelve estadísticas agregadas de visitas:
 * hoy, mes actual, año actual, total y desglose por país.
 */
export async function getVisitStats(): Promise<VisitorStatsSummary> {
  const supabase = requireSupabaseClient();

  const now = new Date();
  const startOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const { data, error } = await supabase
    .from("visitor_stats")
    .select("visited_at, country_code, country_name")
    .order("visited_at", { ascending: false });

  if (error) throw new Error(error.message);

  const visits = (data ?? []) as VisitorStat[];

  const countSince = (start: Date) =>
    visits.filter((v) => new Date(v.visited_at) >= start).length;

  const visitsToday = countSince(startOfDay);
  const visitsMonth = countSince(startOfMonth);
  const visitsYear = countSince(startOfYear);
  const visitsTotal = visits.length;

  const byCountryMap = new Map<
    string,
    { countryCode: string; countryName: string; visits: number }
  >();

  for (const v of visits) {
    const key = v.country_code;
    const existing = byCountryMap.get(key);
    if (existing) {
      existing.visits += 1;
    } else {
      byCountryMap.set(key, {
        countryCode: v.country_code,
        countryName: v.country_name,
        visits: 1,
      });
    }
  }

  const visitsByCountry = Array.from(byCountryMap.values()).sort(
    (a, b) => b.visits - a.visits,
  );

  return {
    visitsToday,
    visitsMonth,
    visitsYear,
    visitsTotal,
    visitsByCountry,
  };
}
