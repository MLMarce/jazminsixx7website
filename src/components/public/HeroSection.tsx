"use client";

import React from "react";
import { ArrowDownRight, ExternalLink, MessageSquare, Sparkles } from "lucide-react";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import {
  SocialIcon,
  getPlatformDisplayName,
} from "@/components/shared/SocialIcon";
import type {
  ButtonStyleOption,
  Profile,
  SiteSettingsExtra,
  SocialLink,
} from "@/types/database";

interface HeroSectionProps {
  profile: Profile;
  socialLinks: SocialLink[];
  settingsExtra: SiteSettingsExtra;
  onContactClick: () => void;
}

export function getPrimaryButtonStyle(styleOption: ButtonStyleOption = "glow"): React.CSSProperties {
  if (styleOption === "outline") {
    return {
      borderColor: "var(--brand-primary)",
      color: "var(--brand-primary)",
      backgroundColor: "rgba(255,255,255,0.03)",
    };
  }
  if (styleOption === "solid") {
    return {
      backgroundColor: "var(--brand-primary)",
      borderColor: "var(--brand-primary)",
      color: "#020617",
    };
  }
  if (styleOption === "popular") {
    return {
      backgroundColor: "var(--brand-secondary)",
      borderColor: "var(--brand-secondary)",
      color: "#020617",
    };
  }
  return {
    background: "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
    borderColor: "var(--brand-primary)",
    color: "#020617",
    boxShadow: "0 12px 32px -8px var(--brand-primary)",
  };
}

export function HeroSection({
  profile,
  socialLinks,
  settingsExtra,
  onContactClick,
}: HeroSectionProps) {
  const showAvailability = settingsExtra.show_availability ?? true;
  const buttonStyle = settingsExtra.button_style ?? "glow";
  const heroTagline =
    settingsExtra.hero_tagline?.trim() ||
    "Contenido exclusivo & experiencias personalizadas";

  const avatarSrc = getOptimizedCloudinaryUrl(profile.avatar_url, {
    width: 520,
    height: 520,
    crop: "fill",
    gravity: "face",
    quality: "auto:best",
  });

  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <section id="inicio" className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-25 blur-[120px]"
        style={{ backgroundColor: "var(--brand-primary)" }}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          {/* Avatar */}
          <div className="relative mb-6">
            <div
              className="absolute -inset-1.5 rounded-full opacity-65 blur-md"
              style={{
                background:
                  "linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))",
              }}
            />
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-2 border-white/20 bg-slate-900 sm:h-40 sm:w-40">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-3xl font-bold text-cyan-300">
                  {initials || "M"}
                </div>
              )}
            </div>

            {showAvailability && (
              <div className="mt-3 flex justify-center">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md ${profile.is_available
                    ? "border-emerald-400/35 bg-emerald-950/70 text-emerald-300"
                    : "border-slate-500/35 bg-slate-900/80 text-slate-300"
                    }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${profile.is_available
                      ? "bg-emerald-400 animate-pulse"
                      : "bg-slate-400"
                      }`}
                  />
                  {profile.availability_text ||
                    (profile.is_available ? "Disponible" : "Agenda limitada")}
                </span>
              </div>
            )}
          </div>

          {/* Tagline */}
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs font-medium text-slate-300">
            <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
            <span>{heroTagline}</span>
          </div>

          {/* Artistic name */}
          <h1 className="bg-gradient-to-b from-white via-white to-slate-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-6xl">
            {profile.name}
          </h1>

          {/* Description */}
          {profile.description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {profile.description}
            </p>
          )}

          {/* CTA Buttons */}
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <a
              href="#servicios"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3.5 text-sm font-semibold transition-all hover:scale-[1.02] active:scale-[0.99] sm:w-auto"
              style={getPrimaryButtonStyle(buttonStyle)}
            >
              <span>Ver servicios y paquetes</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={onContactClick}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-white/30 hover:bg-white/[0.1] sm:w-auto"
            >
              <MessageSquare className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>Consultar ahora</span>
            </button>
          </div>

          {/* Social links */}
          {socialLinks.length > 0 && (
            <div className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-white sm:text-sm"
                >
                  <span style={{ color: "var(--brand-primary)" }}>
                    <SocialIcon platform={link.platform} className="h-4 w-4" />
                  </span>
                  <span>
                    {link.label?.trim() || getPlatformDisplayName(link.platform)}
                  </span>
                  <ExternalLink className="h-3 w-3 opacity-40 transition-opacity group-hover:opacity-90" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
