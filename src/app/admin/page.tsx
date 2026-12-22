"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  RefreshCw,
  Settings,
  Share2,
  TrendingUp,
  Trash2,
  User,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useDashboardData } from "@/hooks/useAdminModules";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import { retryPendingDeletion } from "@/lib/services/settings";
import { useToast } from "@/contexts/ToastContext";

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const { stats, pendingDeletions, loading, error, reload } = useDashboardData();
  const toast = useToast();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const handleRetryCleanup = async (id: string) => {
    setRetryingId(id);
    try {
      await retryPendingDeletion(id);
      toast.success("Imagen residual eliminada de Cloudinary.");
      await reload();
    } catch (err) {
      toast.error(
        "No se pudo completar la limpieza",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setRetryingId(null);
    }
  };

  const statCards = [
    {
      label: "Servicios activos",
      value: stats ? `${stats.activeServicesCount} / ${stats.totalServicesCount}` : "—",
      icon: Package,
      href: "/admin/services/",
    },
    {
      label: "Variantes activas",
      value: stats ? `${stats.activeVariantsCount} / ${stats.totalVariantsCount}` : "—",
      icon: Layers,
      href: "/admin/services/",
    },
    {
      label: "Fotografías en galería",
      value: stats ? `${stats.activeGalleryCount} / ${stats.galleryCount}` : "—",
      icon: ImageIcon,
      href: "/admin/gallery/",
    },
    {
      label: "Redes activas",
      value: stats ? String(stats.activeSocialLinksCount) : "—",
      icon: Share2,
      href: "/admin/social/",
    },
    {
      label: "Métodos de pago activos",
      value: stats ? String(stats.activePaymentMethodsCount) : "—",
      icon: CreditCard,
      href: "/admin/payments/",
    },
    {
      label: "Visitas hoy",
      value: stats ? String(stats.visitsToday) : "—",
      icon: TrendingUp,
      href: "/admin/",
    },
    {
      label: "Visitas este mes",
      value: stats ? String(stats.visitsMonth) : "—",
      icon: TrendingUp,
      href: "/admin/",
    },
    {
      label: "Visitas este año",
      value: stats ? String(stats.visitsYear) : "—",
      icon: TrendingUp,
      href: "/admin/",
    },
    {
      label: "Visitas totales",
      value: stats ? String(stats.visitsTotal) : "—",
      icon: Globe,
      href: "/admin/",
    },
  ];

  const quickLinks = [
    {
      title: "Mi perfil",
      desc: "Nombre artístico, biografía, disponibilidad y foto de perfil.",
      href: "/admin/profile/",
      icon: User,
    },
    {
      title: "Servicios y variantes",
      desc: "Paquetes, precios, monedas, duración y destacados populares.",
      href: "/admin/services/",
      icon: Package,
    },
    {
      title: "Galería fotográfica",
      desc: "Subida múltiple a Cloudinary, categorías, orden y portada.",
      href: "/admin/gallery/",
      icon: ImageIcon,
    },
    {
      title: "Redes sociales",
      desc: "Canales de contacto y enlaces externos ordenados.",
      href: "/admin/social/",
      icon: Share2,
    },
    {
      title: "Métodos de pago",
      desc: "PayPal, alias de Mercado Pago y billeteras cripto con QR.",
      href: "/admin/payments/",
      icon: CreditCard,
    },
    {
      title: "Configuración visual",
      desc: "Colores de acento, fondo, estilo de botones y visibilidad.",
      href: "/admin/settings/",
      icon: Settings,
    },
  ];

  return (
    <AdminGuard
      title="Dashboard"
      description="Resumen general de tu landing exclusiva y accesos rápidos."
      actions={
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors sm:text-sm"
        >
          <span>Ver landing</span>
          <ExternalLink className="h-4 w-4" />
        </Link>
      }
    >
      <div className="space-y-8">
        {/* Resumen del perfil */}
        {profile && (
          <section className="glass-card flex flex-col justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/30 bg-slate-900">
                {profile.avatar_url ? (
                  <img
                    src={getOptimizedCloudinaryUrl(profile.avatar_url, {
                      width: 200,
                      height: 200,
                      crop: "fill",
                      gravity: "face",
                    })}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg font-bold text-cyan-300">
                    {profile.name[0]?.toUpperCase() || "M"}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-bold text-white">
                    {profile.name}
                  </h2>
                  <Badge variant={profile.is_active ? "emerald" : "rose"}>
                    {profile.is_active ? "Landing pública activa" : "Landing pausada"}
                  </Badge>
                  <Badge variant={profile.is_available ? "cyan" : "slate"}>
                    {profile.availability_text}
                  </Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-300">
                  {profile.description || "Sin descripción configurada."}
                </p>
              </div>
            </div>

            <Link
              href="/admin/profile/"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white hover:border-cyan-400/40 hover:bg-cyan-500/10 transition-colors"
            >
              <span>Editar perfil</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        )}

        {/* Estadísticas */}
        {error ? (
          <div className="glass-card flex items-center justify-between rounded-2xl border border-rose-500/30 p-5 text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="glass-card group rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-2 text-cyan-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
                  </div>
                  <p className="mt-4 text-2xl font-bold text-white">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{card.label}</p>
                </Link>
              );
            })}
          </section>
        )}

        {/* Visitas por país */}
        {stats &&
          stats.visitsByCountry.length > 0 && (
            <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Visitas por país
                </h2>
                <span className="text-xs font-medium text-cyan-400">
                  {stats.visitsTotal} total
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {stats.visitsByCountry.slice(0, 8).map((country) => (
                  <div
                    key={country.countryCode}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-3"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-200">
                        {country.countryName === "Argentina" ? country.countryName : ""}
                      </span>
                      <span className="text-xs font-bold text-cyan-400">
                        {country.countryCode}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {country.visits} visita{country.visits !== 1 ? "s" : ""}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* Limpiezas pendientes de Cloudinary */}
        {pendingDeletions.length > 0 && (
          <section className="rounded-3xl border border-amber-400/30 bg-amber-500/5 p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="flex-1">
                <h2 className="text-base font-semibold text-amber-200">
                  Limpiezas pendientes en Cloudinary ({pendingDeletions.length})
                </h2>
                <p className="mt-1 text-xs text-amber-100/80">
                  Algunas imágenes reemplazadas no pudieron eliminarse de Cloudinary
                  en el primer intento. Podés reintentar su eliminación segura acá.
                </p>
                <div className="mt-4 space-y-2">
                  {pendingDeletions.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-slate-200">
                          {item.public_id}
                        </p>
                        <p className="text-slate-400">
                          Intentos: {item.attempts}
                          {item.last_error ? ` · ${item.last_error}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={retryingId === item.id}
                        onClick={() => void handleRetryCleanup(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                      >
                        {retryingId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Reintentar borrado</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Accesos rápidos */}
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">
            Módulos de gestión
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="glass-card group flex items-start gap-4 rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/40"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-cyan-300 group-hover:border-cyan-400/40 group-hover:bg-cyan-500/10">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-white group-hover:text-cyan-200">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </AdminGuard>
  );
}
