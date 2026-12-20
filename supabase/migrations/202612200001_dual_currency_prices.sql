-- 202612200001_dual_currency_prices.sql
-- Agrega precios duales (ARS y USD) a cada variante de servicio.
--
-- Cada variante ahora almacena su precio en ambas monedas:
--   price_usd  -> precio en dólares estadounidenses
--   price_ars  -> precio en pesos argentinos
--
-- Las columnas legacy `price` y `currency` se mantienen por retrocompatibilidad,
-- pero la aplicación usa `price_usd` y `price_ars` como fuente de verdad.
--
-- Ejecutar este archivo en el SQL Editor de Supabase.

-- 1. Agregar las nuevas columnas (no destructivo)
ALTER TABLE public.service_variants
  ADD COLUMN IF NOT EXISTS price_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS price_ars NUMERIC(12, 2) NOT NULL DEFAULT 0;

-- 2. Migrar datos existentes: copiar el precio legacy a la moneda correspondiente
--    Las variantes ya creadas suelen tener currency = 'USD'.
UPDATE public.service_variants
SET price_usd = price
WHERE currency ILIKE 'USD';

UPDATE public.service_variants
SET price_ars = price
WHERE currency ILIKE 'ARS';

-- 3. Restricciones de integridad: precios no negativos en ambas monedas
ALTER TABLE public.service_variants
  ADD CONSTRAINT chk_service_variants_price_usd_non_negative CHECK (price_usd >= 0);

ALTER TABLE public.service_variants
  ADD CONSTRAINT chk_service_variants_price_ars_non_negative CHECK (price_ars >= 0);

-- 4. Reemplazar índice de ordenamiento por precio usando price_usd (moneda de referencia)
DROP INDEX IF EXISTS public.idx_service_variants_service_active_price;
CREATE INDEX IF NOT EXISTS idx_service_variants_service_active_price_usd
  ON public.service_variants(service_id, is_active, price_usd ASC, sort_order ASC);

-- 5. Documentación de columnas
COMMENT ON COLUMN public.service_variants.price_usd IS 'Precio de la variante en dólares estadounidenses (USD)';
COMMENT ON COLUMN public.service_variants.price_ars IS 'Precio de la variante en pesos argentinos (ARS)';
COMMENT ON COLUMN public.service_variants.price IS 'Precio legacy (moneda única). Se conserva por retrocompatibilidad.';
COMMENT ON COLUMN public.service_variants.currency IS 'Moneda legacy / de referencia. Se conserva por retrocompatibilidad.';

-- NOTA:
-- Las variantes existentes que tuvieran currency distinto de USD/ARS quedarán con 0 en
-- ambas columnas nuevas. Revisalas y actualizalas manualmente, por ejemplo:
--   UPDATE public.service_variants SET price_ars = price_usd * 1200 WHERE price_ars = 0;
