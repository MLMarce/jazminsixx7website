-- 202612170004_indexes_and_constraints.sql
-- Índices de rendimiento y restricciones de integridad de datos.

-- Restricciones de negocio y validación
ALTER TABLE public.profiles
  ADD CONSTRAINT chk_profiles_name_not_blank CHECK (char_length(trim(name)) > 0);

ALTER TABLE public.services
  ADD CONSTRAINT chk_services_title_not_blank CHECK (char_length(trim(title)) > 0);

ALTER TABLE public.service_variants
  ADD CONSTRAINT chk_service_variants_name_not_blank CHECK (char_length(trim(name)) > 0),
  ADD CONSTRAINT chk_service_variants_price_non_negative CHECK (price >= 0),
  ADD CONSTRAINT chk_service_variants_currency_valid CHECK (currency ~ '^[A-Z]{3,6}$');

ALTER TABLE public.gallery
  ADD CONSTRAINT chk_gallery_url_not_blank CHECK (char_length(trim(image_url)) > 0),
  ADD CONSTRAINT chk_gallery_public_id_not_blank CHECK (char_length(trim(public_id)) > 0);

ALTER TABLE public.social_links
  ADD CONSTRAINT chk_social_links_platform_not_blank CHECK (char_length(trim(platform)) > 0),
  ADD CONSTRAINT chk_social_links_url_valid CHECK (url ~* '^https?://');

ALTER TABLE public.payment_methods
  ADD CONSTRAINT chk_payment_methods_type_valid CHECK (type IN ('paypal', 'mercadopago', 'crypto')),
  ADD CONSTRAINT chk_payment_methods_label_not_blank CHECK (char_length(trim(label)) > 0);

ALTER TABLE public.payment_method_images
  ADD CONSTRAINT chk_payment_method_images_url_not_blank CHECK (char_length(trim(image_url)) > 0),
  ADD CONSTRAINT chk_payment_method_images_public_id_not_blank CHECK (char_length(trim(public_id)) > 0);

ALTER TABLE public.site_settings
  ADD CONSTRAINT chk_site_settings_primary_hex CHECK (primary_color ~* '^#[0-9a-f]{6}$'),
  ADD CONSTRAINT chk_site_settings_secondary_hex CHECK (secondary_color ~* '^#[0-9a-f]{6}$'),
  ADD CONSTRAINT chk_site_settings_background_hex CHECK (background_color ~* '^#[0-9a-f]{6}$');

-- Índices para consultas públicas y ordenamiento
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);

CREATE INDEX IF NOT EXISTS idx_services_profile_active_popular_order
  ON public.services(profile_id, is_active, is_popular DESC, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_service_variants_service_active_price
  ON public.service_variants(service_id, is_active, price ASC, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_gallery_profile_active_order
  ON public.gallery(profile_id, is_active, sort_order ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_gallery_category
  ON public.gallery(profile_id, category) WHERE category IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_social_links_profile_active_order
  ON public.social_links(profile_id, is_active, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_payment_methods_profile_active_type_order
  ON public.payment_methods(profile_id, is_active, type, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_payment_method_images_method_id
  ON public.payment_method_images(payment_method_id);

CREATE INDEX IF NOT EXISTS idx_cloudinary_pending_deletions_profile
  ON public.cloudinary_pending_deletions(profile_id, created_at ASC);
