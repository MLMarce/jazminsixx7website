-- seed.sql
-- Datos iniciales de demostración (sin credenciales ni secretos).
-- Luego de crear el usuario propietario en Supabase Auth, vincularlo ejecutando:
--   UPDATE public.profiles SET user_id = '<AUTH_USER_UUID>' WHERE slug = 'jazmin-sixx';

DO $$
DECLARE
  v_profile_id UUID := '11111111-1111-4111-8111-111111111111';
  v_srv_videos UUID := '22222222-2222-4222-8222-222222222201';
  v_srv_calls  UUID := '22222222-2222-4222-8222-222222222202';
  v_srv_packs  UUID := '22222222-2222-4222-8222-222222222203';
  v_srv_vip    UUID := '22222222-2222-4222-8222-222222222204';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles) THEN
    INSERT INTO public.profiles (
      id,
      user_id,
      name,
      description,
      slug,
      availability_text,
      is_available,
      is_active
    ) VALUES (
      v_profile_id,
      NULL,
      'Jazmin Sixx',
      'Modelo & creadora digital. Sesiones personalizadas, sets exclusivos y experiencias privadas diseñadas a medida.',
      'jazmin-sixx',
      'Disponible hoy',
      true,
      true
    );

    -- Servicios
    INSERT INTO public.services (id, profile_id, title, description, is_popular, is_active, sort_order)
    VALUES
      (
        v_srv_videos,
        v_profile_id,
        'Videos Personalizados',
        'Producción en alta definición pensada según tus preferencias, con entrega privada y rápida.',
        true,
        true,
        1
      ),
      (
        v_srv_calls,
        v_profile_id,
        'Videollamadas Privadas',
        'Sesiones en vivo 1 a 1 con audio e imagen nítida, coordinando horario previamente.',
        true,
        true,
        2
      ),
      (
        v_srv_packs,
        v_profile_id,
        'Packs de Fotos HD',
        'Colecciones temáticas curadas en máxima resolución listas para descarga.',
        false,
        true,
        3
      ),
      (
        v_srv_vip,
        v_profile_id,
        'Acceso VIP Mensual',
        'Canal privado con actualizaciones semanales, material inédito y prioridad en reservas.',
        false,
        true,
        4
      );

    -- Variantes de servicios (precio dual: USD y ARS de referencia).
    -- price_ars es un valor de ejemplo; ajustalo al tipo de cambio real que uses.
    INSERT INTO public.service_variants (
      service_id, name, duration, price_usd, price_ars, price, currency, is_active, sort_order
    )
    VALUES
      (v_srv_videos, 'Clip Express', '3 minutos', 15.00, 15.00, 15.00, 'USD', true, 1),
      (v_srv_videos, 'Edición Estándar', '5 minutos', 25.00, 25.00, 25.00, 'USD', true, 2),
      (v_srv_videos, 'Producción Extendida', '10 minutos', 40.00, 40.00, 40.00, 'USD', true, 3),

      (v_srv_calls, 'Sesión Corta', '10 minutos', 20.00, 20.00, 20.00, 'USD', true, 1),
      (v_srv_calls, 'Sesión Completa', '20 minutos', 35.00, 35.00, 35.00, 'USD', true, 2),
      (v_srv_calls, 'Sesión Premium', '30 minutos', 50.00, 50.00, 50.00, 'USD', true, 3),

      (v_srv_packs, 'Mini Set (15 fotos)', NULL, 10.00, 10.00, 10.00, 'USD', true, 1),
      (v_srv_packs, 'Set Completo (35 fotos)', NULL, 22.00, 22.00, 22.00, 'USD', true, 2),

      (v_srv_vip, 'Pase 30 días', '1 mes', 18.00, 18.00, 18.00, 'USD', true, 1),
      (v_srv_vip, 'Pase Trimestral', '3 meses', 45.00, 45.00, 45.00, 'USD', true, 2);

    -- Redes sociales de ejemplo
    INSERT INTO public.social_links (profile_id, platform, label, url, is_active, sort_order)
    VALUES
      (v_profile_id, 'instagram', 'Instagram Oficial', 'https://instagram.com/', true, 1),
      (v_profile_id, 'telegram', 'Canal & Contacto Telegram', 'https://t.me/', true, 2),
      (v_profile_id, 'x', 'X / Twitter', 'https://x.com/', true, 3),
      (v_profile_id, 'tiktok', 'TikTok', 'https://tiktok.com/', true, 4);

    -- Métodos de pago de ejemplo
    INSERT INTO public.payment_methods (profile_id, type, label, is_active, sort_order, configuration)
    VALUES
      (
        v_profile_id,
        'paypal',
        'PayPal Internacional',
        true,
        1,
        '{"email": "pagos@ejemplo.com", "payment_url": "https://paypal.me/"}'::jsonb
      ),
      (
        v_profile_id,
        'mercadopago',
        'Mercado Pago (ARS)',
        true,
        2,
        '{"alias": "jazmin.sixx.mp", "identifier": "Cuenta verificada ARS"}'::jsonb
      ),
      (
        v_profile_id,
        'crypto',
        'USDT (TRC20)',
        true,
        3,
        '{"coin_name": "USDT", "network": "TRC20 (Tron)", "wallet_address": "TReemplazarPorTuBilleteraTRC20Real"}'::jsonb
      );
  END IF;
END $$;
