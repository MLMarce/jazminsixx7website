"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Lock, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePublicLanding } from "@/hooks/usePublicLanding";
import { Skeleton } from "@/components/ui/Skeleton";
import { VisitorProvider } from "@/contexts/VisitorContext";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { GallerySection } from "./GallerySection";
import { ServicesSection } from "./ServicesSection";
import { PaymentMethodsSection } from "./PaymentMethodsSection";
import { FooterSection } from "./FooterSection";
import { ContactModal } from "./ContactModal";
import { CurrencyPicker } from "./CurrencyPicker";
import type { ServiceVariant, ServiceWithVariants } from "@/types/database";

export function LandingView() {
  const { configured, data, loading, error, reload } = usePublicLanding();
  const [contactOpen, setContactOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<{
    service: ServiceWithVariants;
    variant: ServiceVariant;
  } | null>(null);

  useEffect(() => {
    if (!data.siteSettings) return;
    const root = document.documentElement;
    root.style.setProperty(
      "--brand-primary",
      data.siteSettings.primary_color || "#22d3ee",
    );
    root.style.setProperty(
      "--brand-secondary",
      data.siteSettings.secondary_color || "#06b6d4",
    );
    root.style.setProperty(
      "--brand-bg",
      data.siteSettings.background_color || "#04070d",
    );
  }, [data.siteSettings]);

  const handleOpenGeneralContact = () => {
    setSelectedService(null);
    setContactOpen(true);
  };

  const handleConsultService = (
    service: ServiceWithVariants,
    variant: ServiceVariant,
  ) => {
    setSelectedService({ service, variant });
    setContactOpen(true);
  };

  if (!configured) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="glass-card max-w-lg rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            Configuración pendiente de Supabase
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Definí las variables{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            y{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            en tu archivo{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              .env.local
            </code>{" "}
            y ejecutá las migraciones de{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              /supabase
            </code>{" "}
            para activar la landing pública.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/admin/login/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Ir al acceso administrativo</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-36 w-36 rounded-full" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="glass-card max-w-md rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 text-xl font-bold text-white">
            No pudimos cargar el perfil
          </h1>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reintentar</span>
          </button>
        </div>
      </main>
    );
  }

  if (!data.profile) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="glass-card max-w-md rounded-3xl p-8 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-cyan-400" />
          <h1 className="mt-4 text-xl font-bold text-white">
            Perfil en preparación
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            El perfil público aún no fue publicado o se encuentra pausado
            temporalmente.
          </p>
          <Link
            href="/admin/login/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Acceso propietaria</span>
          </Link>
        </div>
      </main>
    );
  }

  const settingsExtra = data.siteSettings?.settings ?? {};
  const showGallery = settingsExtra.show_gallery ?? true;
  const showPayments = settingsExtra.show_payments ?? true;
  const buttonStyle = settingsExtra.button_style ?? "glow";

  return (
    <VisitorProvider>
      <div className="min-h-screen flex flex-col">
        <Navbar
        profileName={data.profile.name}
        showGallery={showGallery && data.gallery.length > 0}
        showPayments={showPayments && data.paymentMethods.length > 0}
        onContactClick={handleOpenGeneralContact}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex justify-end mt-2 mb-4">
          <CurrencyPicker />
        </div>
      </div>

      <main className="flex-1">
        <HeroSection
          profile={data.profile}
          socialLinks={data.socialLinks}
          settingsExtra={settingsExtra}
          onContactClick={handleOpenGeneralContact}
        />

        {showGallery && (
          <GallerySection items={data.gallery} />
        )}

        <ServicesSection
          services={data.services}
          buttonStyle={buttonStyle}
          onConsultService={handleConsultService}
        />

        {showPayments && (
          <PaymentMethodsSection methods={data.paymentMethods} />
        )}
      </main>

      <FooterSection
        profileName={data.profile.name}
        socialLinks={data.socialLinks}
        footerNote={settingsExtra.footer_note}
        onContactClick={handleOpenGeneralContact}
      />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        profileName={data.profile.name}
        socialLinks={data.socialLinks}
        selectedService={selectedService}
      />
    </div>
    </VisitorProvider>
  );
}
