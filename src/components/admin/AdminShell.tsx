"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Share2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface AdminShellProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/profile/", label: "Mi perfil", icon: User },
  { href: "/admin/services/", label: "Servicios", icon: Package },
  { href: "/admin/gallery/", label: "Galería", icon: ImageIcon },
  { href: "/admin/social/", label: "Redes sociales", icon: Share2 },
  { href: "/admin/payments/", label: "Métodos de pago", icon: CreditCard },
  { href: "/admin/settings/", label: "Configuración", icon: Settings },
];

export function AdminShell({
  title,
  description,
  actions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const { profile, user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const normalizePath = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  const currentPath = normalizePath(pathname || "/admin/");

  const handleSignOut = async () => {
    await signOut();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">
              {profile?.name || "Panel Admin"}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {user?.email || "Administración"}
            </p>
          </div>
        </div>

        <nav aria-label="Menú administrativo" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "border border-cyan-400/35 bg-cyan-500/15 text-cyan-200 shadow-sm"
                    : "border border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-cyan-300" : "text-slate-400"}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 p-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-400/40 hover:text-white transition-colors"
        >
          <span>Ver página pública</span>
          <ExternalLink className="h-3.5 w-3.5 text-cyan-400" />
        </Link>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#04070d] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/10 bg-[#070c16]/95 backdrop-blur-xl lg:block">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-white/10 bg-[#070c16]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="absolute top-3.5 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#04070d]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menú"
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-white sm:text-xl">
                  {title}
                </h1>
                {description && (
                  <p className="truncate text-xs text-slate-400 sm:text-sm">
                    {description}
                  </p>
                )}
              </div>
            </div>

            {actions && <div className="shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
