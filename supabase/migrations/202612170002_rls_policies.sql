-- 202612170002_rls_policies.sql
-- Políticas estrictas de Row Level Security (RLS) para acceso público anónimo y propietario autenticado.

-- Activar RLS en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_method_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloudinary_pending_deletions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PROFILES
-- ============================================================================
CREATE POLICY "Public can read active profile"
  ON public.profiles
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Owner can read own profile even if inactive"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Owner can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- SERVICES
-- ============================================================================
CREATE POLICY "Public can read active services of active profile"
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own services"
  ON public.services
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert services"
  ON public.services
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own services"
  ON public.services
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own services"
  ON public.services
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = services.profile_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- SERVICE VARIANTS
-- ============================================================================
CREATE POLICY "Public can read active variants of active services"
  ON public.service_variants
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND s.is_active = true
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own service variants"
  ON public.service_variants
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert service variants"
  ON public.service_variants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own service variants"
  ON public.service_variants
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own service variants"
  ON public.service_variants
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.services s
      JOIN public.profiles p ON p.id = s.profile_id
      WHERE s.id = service_variants.service_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- GALLERY
-- ============================================================================
CREATE POLICY "Public can read active gallery items"
  ON public.gallery
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own gallery items"
  ON public.gallery
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert gallery items"
  ON public.gallery
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own gallery items"
  ON public.gallery
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own gallery items"
  ON public.gallery
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = gallery.profile_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- SOCIAL LINKS
-- ============================================================================
CREATE POLICY "Public can read active social links"
  ON public.social_links
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own social links"
  ON public.social_links
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert social links"
  ON public.social_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own social links"
  ON public.social_links
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own social links"
  ON public.social_links
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = social_links.profile_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- PAYMENT METHODS
-- ============================================================================
CREATE POLICY "Public can read active payment methods"
  ON public.payment_methods
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own payment methods"
  ON public.payment_methods
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert payment methods"
  ON public.payment_methods
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own payment methods"
  ON public.payment_methods
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own payment methods"
  ON public.payment_methods
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = payment_methods.profile_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- PAYMENT METHOD IMAGES (QR)
-- ============================================================================
CREATE POLICY "Public can read images of active payment methods"
  ON public.payment_method_images
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND pm.is_active = true
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read all own payment method images"
  ON public.payment_method_images
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert payment method images"
  ON public.payment_method_images
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own payment method images"
  ON public.payment_method_images
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can delete own payment method images"
  ON public.payment_method_images
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.payment_methods pm
      JOIN public.profiles p ON p.id = pm.profile_id
      WHERE pm.id = payment_method_images.payment_method_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- SITE SETTINGS
-- ============================================================================
CREATE POLICY "Public can read site settings of active profile"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = site_settings.profile_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Owner can read own site settings"
  ON public.site_settings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = site_settings.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can insert own site settings"
  ON public.site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = site_settings.profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can update own site settings"
  ON public.site_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = site_settings.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = site_settings.profile_id
        AND p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- CLOUDINARY PENDING DELETIONS (Solo propietario autenticado)
-- ============================================================================
CREATE POLICY "Owner can manage pending cloudinary deletions"
  ON public.cloudinary_pending_deletions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = cloudinary_pending_deletions.profile_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = cloudinary_pending_deletions.profile_id
        AND p.user_id = auth.uid()
    )
  );
