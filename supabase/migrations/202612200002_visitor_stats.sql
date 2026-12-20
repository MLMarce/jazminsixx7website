-- 202612200002_visitor_stats.sql
-- Tabla para registrar visitas de la landing pública y calcular estadísticas
-- del panel administrativo (día, mes, año, total y país de origen).
--
-- Ejecutar este archivo en el SQL Editor de Supabase.

CREATE TABLE IF NOT EXISTS public.visitor_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  country_code TEXT NOT NULL DEFAULT 'XX',
  country_name TEXT NOT NULL DEFAULT 'Desconocido',
  currency TEXT NOT NULL DEFAULT 'USD',
  ip_address TEXT,
  user_agent TEXT,
  path TEXT NOT NULL DEFAULT '/',
  session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Row Level Security
-- ============================================================================
ALTER TABLE public.visitor_stats ENABLE ROW LEVEL SECURITY;

-- Cualquier visitante (anon) puede registrar su propia visita
CREATE POLICY "Anon can insert visitor stats"
  ON public.visitor_stats
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Solo el propietario autenticado puede leer las estadísticas de visitas
CREATE POLICY "Authenticated can read visitor stats"
  ON public.visitor_stats
  FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- Índices para consultas de estadísticas
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_visitor_stats_visited_at
  ON public.visitor_stats(visited_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_stats_country_code
  ON public.visitor_stats(country_code);

CREATE INDEX IF NOT EXISTS idx_visitor_stats_profile_visited
  ON public.visitor_stats(profile_id, visited_at DESC);

-- Comentarios de columnas
COMMENT ON COLUMN public.visitor_stats.country_code IS 'Código ISO del país detectado (ej: AR, US, XX)';
COMMENT ON COLUMN public.visitor_stats.country_name IS 'Nombre del país detectado';
COMMENT ON COLUMN public.visitor_stats.currency IS 'Moneda sugerida para el visitante (ARS si es Argentina, USD en otro caso)';
COMMENT ON COLUMN public.visitor_stats.session_id IS 'Identificador de sesión para agrupar visitas del mismo visitante';
