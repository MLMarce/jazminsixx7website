"use client";

import React, { useEffect, useState } from "react";
import { Loader2, RotateCcw, Save, Sparkles } from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useSiteSettings } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import { isValidHexColor } from "@/lib/utils/format";
import { updateOwnerSiteSettings } from "@/lib/services/settings";
import type { ButtonStyleOption } from "@/types/database";

const DEFAULT_THEME = {
  primaryColor: "#22d3ee",
  secondaryColor: "#06b6d4",
  backgroundColor: "#04070d",
  buttonStyle: "glow" as ButtonStyleOption,
  showAvailability: true,
  showGallery: true,
  showPayments: true,
  heroTagline: "Contenido exclusivo & experiencias personalizadas",
  footerNote: "Todos los derechos reservados.",
};

export default function AdminSettingsPage() {
  const { profile } = useAuth();
  const { settings, loading, error, reload } = useSiteSettings();
  const toast = useToast();

  const [primaryColor, setPrimaryColor] = useState(DEFAULT_THEME.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(
    DEFAULT_THEME.secondaryColor,
  );
  const [backgroundColor, setBackgroundColor] = useState(
    DEFAULT_THEME.backgroundColor,
  );
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleOption>(
    DEFAULT_THEME.buttonStyle,
  );
  const [showAvailability, setShowAvailability] = useState(
    DEFAULT_THEME.showAvailability,
  );
  const [showGallery, setShowGallery] = useState(DEFAULT_THEME.showGallery);
  const [showPayments, setShowPayments] = useState(DEFAULT_THEME.showPayments);
  const [heroTagline, setHeroTagline] = useState(DEFAULT_THEME.heroTagline);
  const [footerNote, setFooterNote] = useState(DEFAULT_THEME.footerNote);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setPrimaryColor(settings.primary_color || DEFAULT_THEME.primaryColor);
    setSecondaryColor(settings.secondary_color || DEFAULT_THEME.secondaryColor);
    setBackgroundColor(
      settings.background_color || DEFAULT_THEME.backgroundColor,
    );
    const extra = settings.settings ?? {};
    setButtonStyle(extra.button_style ?? DEFAULT_THEME.buttonStyle);
    setShowAvailability(extra.show_availability ?? true);
    setShowGallery(extra.show_gallery ?? true);
    setShowPayments(extra.show_payments ?? true);
    setHeroTagline(extra.hero_tagline ?? DEFAULT_THEME.heroTagline);
    setFooterNote(extra.footer_note ?? DEFAULT_THEME.footerNote);
  }, [settings]);

  const handleResetDefaults = () => {
    setPrimaryColor(DEFAULT_THEME.primaryColor);
    setSecondaryColor(DEFAULT_THEME.secondaryColor);
    setBackgroundColor(DEFAULT_THEME.backgroundColor);
    setButtonStyle(DEFAULT_THEME.buttonStyle);
    setShowAvailability(DEFAULT_THEME.showAvailability);
    setShowGallery(DEFAULT_THEME.showGallery);
    setShowPayments(DEFAULT_THEME.showPayments);
    setHeroTagline(DEFAULT_THEME.heroTagline);
    setFooterNote(DEFAULT_THEME.footerNote);
    toast.info("Valores restablecidos", "Guardá para aplicarlos a la landing.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (
      !isValidHexColor(primaryColor) ||
      !isValidHexColor(secondaryColor) ||
      !isValidHexColor(backgroundColor)
    ) {
      toast.error(
        "Colores inválidos",
        "Todos los colores deben usar formato hexadecimal (#RRGGBB).",
      );
      return;
    }

    setSaving(true);
    try {
      await updateOwnerSiteSettings(profile.id, {
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        background_color: backgroundColor,
        settings: {
          button_style: buttonStyle,
          show_availability: showAvailability,
          show_gallery: showGallery,
          show_payments: showPayments,
          hero_tagline: heroTagline.trim(),
          footer_note: footerNote.trim(),
        },
      });
      toast.success(
        "Configuración guardada",
        "La apariencia de la landing pública fue actualizada.",
      );
      await reload();
    } catch (err) {
      toast.error(
        "Error al guardar configuración",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminGuard
      title="Configuración visual"
      description="Personalizá colores, estilo de botones y visibilidad de secciones manteniendo la identidad visual."
    >
      {error && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-96 rounded-3xl" />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="glass-card space-y-6 rounded-3xl p-6 lg:col-span-3"
          >
            {/* Colores */}
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-300">
                Paleta de colores
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Color principal",
                    value: primaryColor,
                    setValue: setPrimaryColor,
                  },
                  {
                    label: "Color secundario",
                    value: secondaryColor,
                    setValue: setSecondaryColor,
                  },
                  {
                    label: "Color de fondo",
                    value: backgroundColor,
                    setValue: setBackgroundColor,
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-2xl border border-white/10 bg-black/40 p-3.5"
                  >
                    <label className="mb-2 block text-xs font-medium text-slate-300">
                      {c.label}
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={isValidHexColor(c.value) ? c.value : "#22d3ee"}
                        onChange={(e) => c.setValue(e.target.value)}
                        className="h-9 w-10 cursor-pointer rounded-lg border border-white/15 bg-transparent"
                      />
                      <input
                        type="text"
                        value={c.value}
                        onChange={(e) => c.setValue(e.target.value)}
                        maxLength={7}
                        className="w-full rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Estilo de botones */}
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-300">
                Estilo de botones principales
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { id: "glow", label: "Glow Luminoso" },
                    { id: "solid", label: "Sólido" },
                    { id: "outline", label: "Contorno" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setButtonStyle(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                      buttonStyle === opt.id
                        ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                        : "border-white/10 bg-black/40 text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Textos */}
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Subtítulo / Tagline del Hero
                </label>
                <input
                  type="text"
                  value={heroTagline}
                  onChange={(e) => setHeroTagline(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nota legal / copyright del Footer
                </label>
                <input
                  type="text"
                  value={footerNote}
                  onChange={(e) => setFooterNote(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Visibilidad opcional */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Elementos visibles
              </h2>
              {[
                {
                  label: "Mostrar indicador de disponibilidad en el Hero",
                  checked: showAvailability,
                  onChange: setShowAvailability,
                },
                {
                  label: "Mostrar sección de Galería fotográfica",
                  checked: showGallery,
                  onChange: setShowGallery,
                },
                {
                  label: "Mostrar sección de Métodos de pago",
                  checked: showPayments,
                  onChange: setShowPayments,
                },
              ].map((toggle) => (
                <label
                  key={toggle.label}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs font-medium text-slate-200"
                >
                  <span>{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={toggle.checked}
                    onChange={(e) => toggle.onChange(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restablecer predeterminados</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Guardar configuración</span>
              </button>
            </div>
          </form>

          {/* Vista previa visual */}
          <aside className="lg:col-span-2">
            <div
              className="sticky top-24 rounded-3xl border border-white/10 p-6 text-center shadow-2xl"
              style={{
                backgroundColor: isValidHexColor(backgroundColor)
                  ? backgroundColor
                  : "#04070d",
              }}
            >
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Vista previa de estilo
              </p>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: primaryColor }}
                />
                <span>{heroTagline || "Tagline"}</span>
              </div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-sm font-bold text-white">
                  Tarjeta de ejemplo
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Así lucen tus acentos y botones principales.
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <span
                    className="inline-flex items-center justify-center rounded-xl border px-4 py-2.5 text-xs font-semibold"
                    style={
                      buttonStyle === "outline"
                        ? {
                            borderColor: primaryColor,
                            color: primaryColor,
                            backgroundColor: "transparent",
                          }
                        : buttonStyle === "solid"
                          ? {
                              backgroundColor: primaryColor,
                              borderColor: primaryColor,
                              color: "#020617",
                            }
                          : {
                              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                              borderColor: primaryColor,
                              color: "#020617",
                              boxShadow: `0 10px 26px -6px ${primaryColor}`,
                            }
                    }
                  >
                    Botón principal ({buttonStyle})
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </AdminGuard>
  );
}
