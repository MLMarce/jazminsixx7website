"use client";

import React, { useMemo, useState } from "react";
import { Check, Clock, Flame, MessageSquare, Sparkles } from "lucide-react";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import { formatPrice, preparePublicServices } from "@/lib/utils/format";
import { getPrimaryButtonStyle } from "./HeroSection";
import { useVisitor } from "@/contexts/VisitorContext";
import type {
  ButtonStyleOption,
  ServiceVariant,
  ServiceWithVariants,
} from "@/types/database";

interface ServicesSectionProps {
  services: ServiceWithVariants[];
  buttonStyle?: ButtonStyleOption;
  onConsultService: (service: ServiceWithVariants, variant: ServiceVariant) => void;
}

export function ServicesSection({
  services,
  buttonStyle = "glow",
  onConsultService,
}: ServicesSectionProps) {
  const orderedServices = useMemo(
    () => preparePublicServices(services),
    [services],
  );

  const { currency: visitorCurrency = "USD" } = useVisitor();
  const displayCurrency: "ARS" | "USD" =
    visitorCurrency === "ARS" ? "ARS" : "USD";

  const priceForVariant = (variant: ServiceVariant): number =>
    displayCurrency === "ARS" ? Number(variant.price_ars) : Number(variant.price_usd);

  const [selectedVariantByService, setSelectedVariantByService] = useState<
    Record<string, string>
  >({});

  return (
    <section id="servicios" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: "var(--brand-primary)" }}
          >
            Catálogo Exclusivo
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Servicios y paquetes
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            Elegí la opción que mejor se adapte a lo que buscás y consultá
            disponibilidad directamente.
          </p>
        </div>

        {orderedServices.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center rounded-2xl p-12 text-center">
            <Sparkles className="h-10 w-10 text-slate-500" />
            <p className="mt-3 text-sm text-slate-300">
              No hay servicios disponibles en este momento.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {orderedServices.map((service) => {
              const variants = service.service_variants;
              const selectedVariantId =
                selectedVariantByService[service.id] ?? variants[0].id;
              const selectedVariant =
                variants.find((v) => v.id === selectedVariantId) ?? variants[0];

              const imageUrl = getOptimizedCloudinaryUrl(service.image_url, {
                width: 800,
                height: 460,
                crop: "fill",
                quality: "auto:good",
              });

              return (
                <article
                  key={service.id}
                  className={`group relative flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 ${service.is_popular ? "glass-card-popular" : "glass-card"
                    }`}
                >
                  {/* Top popular ribbon */}
                  {service.is_popular && (
                    <div
                      className="flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-950"
                      style={{
                        background:
                          "linear-gradient(90deg, var(--brand-primary), var(--brand-secondary))",
                      }}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      <span>Más popular</span>
                    </div>
                  )}

                  {imageUrl && (
                    <div className="relative h-44 w-full overflow-hidden border-b border-white/10">
                      <img
                        src={imageUrl}
                        alt={service.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060a13] via-transparent to-transparent" />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold tracking-tight text-white">
                        {service.title}
                      </h3>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300">
                        Desde{" "}
                        <strong className="text-white">
                          {formatPrice(
                            priceForVariant(variants[0]),
                            displayCurrency,
                          )}
                        </strong>
                      </span>
                    </div>

                    {service.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                        {service.description}
                      </p>
                    )}

                    {/* Variants selector */}
                    <div className="mt-5 flex-1 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Opciones disponibles
                      </p>
                      <div className="space-y-2">
                        {variants.map((variant) => {
                          const isSelected = variant.id === selectedVariant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              onClick={() =>
                                setSelectedVariantByService((prev) => ({
                                  ...prev,
                                  [service.id]: variant.id,
                                }))
                              }
                              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${isSelected
                                ? "border-cyan-400/60 bg-cyan-500/12 text-white shadow-inner"
                                : "border-white/8 bg-white/[0.02] text-slate-300 hover:border-white/20 hover:bg-white/[0.05]"
                                }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${isSelected
                                    ? "border-cyan-400 bg-cyan-400 text-slate-950"
                                    : "border-white/25"
                                    }`}
                                >
                                  {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-white">
                                    {variant.name}
                                  </p>
                                  {variant.duration && (
                                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                                      <Clock className="h-3 w-3" />
                                      <span>{variant.duration}</span>
                                    </p>
                                  )}
                                </div>
                              </div>

                              <span
                                className="shrink-0 text-sm font-bold"
                                style={{ color: "var(--brand-primary)" }}
                              >
                                {formatPrice(priceForVariant(variant), displayCurrency)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Consult button */}
                    {service.is_popular
                      ? <button
                        type="button"
                        onClick={() => onConsultService(service, selectedVariant)}
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all hover:brightness-110 active:scale-[0.99]"
                        style={getPrimaryButtonStyle("popular")}
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>
                          Consultar ({formatPrice(priceForVariant(selectedVariant), displayCurrency)})
                        </span>
                      </button>
                      : <button
                        type="button"
                        onClick={() => onConsultService(service, selectedVariant)}
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all hover:brightness-110 active:scale-[0.99]"
                        style={getPrimaryButtonStyle(buttonStyle)}
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>
                          Consultar ({formatPrice(priceForVariant(selectedVariant), displayCurrency)})
                        </span>
                      </button>
                    }
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
