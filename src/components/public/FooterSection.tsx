"use client";

import React from "react";
import { MessageSquare, Sparkles } from "lucide-react";
import {
  SocialIcon,
  getPlatformDisplayName,
} from "@/components/shared/SocialIcon";
import type { SocialLink } from "@/types/database";

interface FooterSectionProps {
  profileName: string;
  socialLinks: SocialLink[];
  footerNote?: string;
  onContactClick: () => void;
}

export function FooterSection({
  profileName,
  socialLinks,
  footerNote,
  onContactClick,
}: FooterSectionProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-black/40 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <div>
          <div className="inline-flex items-center gap-2 text-base font-semibold text-white">
            <Sparkles className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            <span>{profileName}</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            © {year} {profileName}. {footerNote || "Todos los derechos reservados."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {socialLinks.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label || getPlatformDisplayName(link.platform)}
              title={link.label || getPlatformDisplayName(link.platform)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors"
            >
              <SocialIcon platform={link.platform} className="h-4 w-4" />
            </a>
          ))}

          <button
            type="button"
            onClick={onContactClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:border-cyan-400/40 hover:bg-cyan-500/10 transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5" style={{ color: "var(--brand-primary)" }} />
            <span>Contacto directo</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
