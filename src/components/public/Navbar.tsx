"use client";

import React from "react";
import { MessageSquare, Sparkles } from "lucide-react";

interface NavbarProps {
  profileName: string;
  showGallery: boolean;
  showPayments: boolean;
  onContactClick: () => void;
}

export function Navbar({
  profileName,
  showGallery,
  showPayments,
  onContactClick,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#04070d]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <a
          href="#inicio"
          className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-white"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5"
            style={{ color: "var(--brand-primary)" }}
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <span>{profileName}</span>
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-6 text-sm text-slate-300 md:flex"
        >
          {showGallery && (
            <a
              href="#galeria"
              className="hover:text-white transition-colors"
            >
              Galería
            </a>
          )}
          <a
            href="#servicios"
            className="hover:text-white transition-colors"
          >
            Servicios
          </a>
          {showPayments && (
            <a
              href="#pagos"
              className="hover:text-white transition-colors"
            >
              Medios de pago
            </a>
          )}
        </nav>

        <button
          type="button"
          onClick={onContactClick}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold text-slate-950 transition-all hover:brightness-110 sm:text-sm"
          style={{
            backgroundColor: "var(--brand-primary)",
            borderColor: "var(--brand-primary)",
            boxShadow: "0 0 24px -6px var(--brand-primary)",
          }}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Contactar</span>
        </button>
      </div>
    </header>
  );
}
