"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit2,
  Flame,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Badge } from "@/components/ui/Badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useServices } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import { formatDualPrices } from "@/lib/utils/format";
import {
  createService,
  createServiceVariant,
  deleteService,
  deleteServiceVariant,
  removeServiceImage,
  replaceServiceImage,
  updateService,
  updateServiceVariant,
} from "@/lib/services/services";
import type {
  ServiceVariant,
  ServiceWithVariants,
} from "@/types/database";

const COMMON_CURRENCIES = ["USD", "ARS", "EUR", "MXN", "CLP", "COP", "BRL"];

export default function AdminServicesPage() {
  const { profile } = useAuth();
  const { services, loading, error, reload } = useServices();
  const toast = useToast();

  // Expandido por servicio
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Modal de Servicio
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] =
    useState<ServiceWithVariants | null>(null);
  const [sTitle, setSTitle] = useState("");
  const [sDescription, setSDescription] = useState("");
  const [sPopular, setSPopular] = useState(false);
  const [sActive, setSActive] = useState(true);
  const [sOrder, setSOrder] = useState(0);
  const [sImageFile, setSImageFile] = useState<File | null>(null);
  const [sSaving, setSSaving] = useState(false);
  const [sUploadProgress, setSUploadProgress] = useState(0);
  const serviceFileRef = useRef<HTMLInputElement | null>(null);

  // Modal de Variante
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [variantParentService, setVariantParentService] =
    useState<ServiceWithVariants | null>(null);
  const [editingVariant, setEditingVariant] = useState<ServiceVariant | null>(
    null,
  );
  const [vName, setVName] = useState("");
  const [vDuration, setVDuration] = useState("");
  const [vPriceUsd, setVPriceUsd] = useState("15");
  const [vPriceArs, setVPriceArs] = useState("15000");
  const [vCurrency, setVCurrency] = useState("USD");
  const [vActive, setVActive] = useState(true);
  const [vOrder, setVOrder] = useState(0);
  const [vSaving, setVSaving] = useState(false);

  // Confirmaciones
  const [deleteServiceTarget, setDeleteServiceTarget] =
    useState<ServiceWithVariants | null>(null);
  const [deleteServiceImageTarget, setDeleteServiceImageTarget] =
    useState<ServiceWithVariants | null>(null);
  const [deleteVariantTarget, setDeleteVariantTarget] =
    useState<ServiceVariant | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const openCreateService = () => {
    setEditingService(null);
    setSTitle("");
    setSDescription("");
    setSPopular(false);
    setSActive(true);
    setSOrder(services.length + 1);
    setSImageFile(null);
    setSUploadProgress(0);
    setServiceModalOpen(true);
  };

  const openEditService = (srv: ServiceWithVariants) => {
    setEditingService(srv);
    setSTitle(srv.title);
    setSDescription(srv.description);
    setSPopular(srv.is_popular);
    setSActive(srv.is_active);
    setSOrder(srv.sort_order);
    setSImageFile(null);
    setSUploadProgress(0);
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!sTitle.trim()) {
      toast.error("El título del servicio es obligatorio.");
      return;
    }

    setSSaving(true);
    try {
      let savedServiceId = editingService?.id ?? "";
      let currentServiceObj = editingService;

      if (editingService) {
        const updated = await updateService(editingService.id, {
          title: sTitle,
          description: sDescription,
          is_popular: sPopular,
          is_active: sActive,
          sort_order: Number(sOrder) || 0,
        });
        currentServiceObj = {
          ...updated,
          service_variants: editingService.service_variants,
        };
      } else {
        const created = await createService(profile.id, {
          title: sTitle,
          description: sDescription,
          is_popular: sPopular,
          is_active: sActive,
          sort_order: Number(sOrder) || 0,
        });
        savedServiceId = created.id;
        currentServiceObj = { ...created, service_variants: [] };
      }

      if (sImageFile && currentServiceObj) {
        const res = await replaceServiceImage(
          currentServiceObj,
          sImageFile,
          setSUploadProgress,
        );
        if (res.cleanupWarning) {
          toast.info("Imagen guardada con aviso", res.cleanupWarning);
        }
      }

      toast.success(
        editingService ? "Servicio actualizado" : "Servicio creado",
      );
      if (savedServiceId) {
        setExpandedIds((prev) => ({ ...prev, [savedServiceId]: true }));
      }
      setServiceModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "Error al guardar servicio",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setSSaving(false);
      setSUploadProgress(0);
    }
  };

  const handleQuickToggle = async (
    srv: ServiceWithVariants,
    field: "is_active" | "is_popular",
  ) => {
    try {
      await updateService(srv.id, { [field]: !srv[field] });
      await reload();
      toast.success(
        field === "is_popular"
          ? srv.is_popular
            ? "Quitado de populares"
            : "Marcado como Más popular"
          : srv.is_active
            ? "Servicio desactivado"
            : "Servicio activado",
      );
    } catch (err) {
      toast.error(
        "Error al actualizar",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleMoveService = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= services.length) return;
    try {
      await Promise.all([
        updateService(services[index].id, { sort_order: targetIdx + 1 }),
        updateService(services[targetIdx].id, { sort_order: index + 1 }),
      ]);
      await reload();
    } catch (err) {
      toast.error(
        "Error al reordenar",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleConfirmDeleteService = async () => {
    if (!deleteServiceTarget) return;
    setConfirmLoading(true);
    try {
      await deleteService(deleteServiceTarget);
      toast.success("Servicio eliminado");
      setDeleteServiceTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar servicio",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleConfirmDeleteServiceImage = async () => {
    if (!deleteServiceImageTarget) return;
    setConfirmLoading(true);
    try {
      await removeServiceImage(deleteServiceImageTarget.id);
      toast.success("Imagen del servicio eliminada");
      setDeleteServiceImageTarget(null);
      setServiceModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar imagen",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  // Variantes
  const openCreateVariant = (srv: ServiceWithVariants) => {
    setVariantParentService(srv);
    setEditingVariant(null);
    setVName("");
    setVDuration("");
    setVPriceUsd("15");
    setVPriceArs("15000");
    setVCurrency("USD");
    setVActive(true);
    setVOrder((srv.service_variants?.length ?? 0) + 1);
    setVariantModalOpen(true);
  };

  const openEditVariant = (srv: ServiceWithVariants, variant: ServiceVariant) => {
    setVariantParentService(srv);
    setEditingVariant(variant);
    setVName(variant.name);
    setVDuration(variant.duration ?? "");
    setVPriceUsd(String(variant.price_usd));
    setVPriceArs(String(variant.price_ars));
    setVCurrency(variant.currency);
    setVActive(variant.is_active);
    setVOrder(variant.sort_order);
    setVariantModalOpen(true);
  };

  const handleSaveVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantParentService) return;

    const numericPriceUsd = Number(vPriceUsd);
    const numericPriceArs = Number(vPriceArs);
    if (!vName.trim()) {
      toast.error("El nombre de la variante es obligatorio.");
      return;
    }
    if (
      !Number.isFinite(numericPriceUsd) ||
      numericPriceUsd < 0 ||
      !Number.isFinite(numericPriceArs) ||
      numericPriceArs < 0
    ) {
      toast.error("Ingresá precios válidos mayores o iguales a 0.");
      return;
    }
    const cleanCurrency = vCurrency.trim().toUpperCase();
    if (!/^[A-Z]{3,6}$/.test(cleanCurrency)) {
      toast.error("La moneda debe tener entre 3 y 6 letras (ej: USD, ARS).");
      return;
    }

    setVSaving(true);
    try {
      if (editingVariant) {
        await updateServiceVariant(editingVariant.id, {
          name: vName,
          duration: vDuration || null,
          price_usd: numericPriceUsd,
          price_ars: numericPriceArs,
          currency: cleanCurrency,
          is_active: vActive,
          sort_order: Number(vOrder) || 0,
        });
        toast.success("Variante actualizada");
      } else {
        await createServiceVariant(variantParentService.id, {
          name: vName,
          duration: vDuration || null,
          price_usd: numericPriceUsd,
          price_ars: numericPriceArs,
          currency: cleanCurrency,
          is_active: vActive,
          sort_order: Number(vOrder) || 0,
        });
        toast.success("Variante creada");
      }
      setVariantModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "Error al guardar variante",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setVSaving(false);
    }
  };

  const handleToggleVariantActive = async (variant: ServiceVariant) => {
    try {
      await updateServiceVariant(variant.id, { is_active: !variant.is_active });
      await reload();
      toast.success(
        variant.is_active ? "Variante desactivada" : "Variante activada",
      );
    } catch (err) {
      toast.error(
        "Error al actualizar variante",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleConfirmDeleteVariant = async () => {
    if (!deleteVariantTarget) return;
    setConfirmLoading(true);
    try {
      await deleteServiceVariant(deleteVariantTarget.id);
      toast.success("Variante eliminada");
      setDeleteVariantTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar variante",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <AdminGuard
      title="Servicios y variantes"
      description="Configurá paquetes, precios por variante, destacados y orden de presentación."
      actions={
        <button
          type="button"
          onClick={openCreateService}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo servicio</span>
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-3xl" />
          <Skeleton className="h-44 rounded-3xl" />
        </div>
      ) : services.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Package className="h-10 w-10 text-slate-500" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            Aún no creaste servicios
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            Creá tu primer servicio y agregale al menos una variante activa para
            que aparezca en la landing pública.
          </p>
          <button
            type="button"
            onClick={openCreateService}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <Plus className="h-4 w-4" />
            <span>Crear primer servicio</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {services.map((srv, idx) => {
            const variants = srv.service_variants ?? [];
            const activeVariantsCount = variants.filter((v) => v.is_active).length;
            const expanded = expandedIds[srv.id] ?? true;

            return (
              <div
                key={srv.id}
                className={`overflow-hidden rounded-3xl transition-all ${
                  srv.is_popular ? "glass-card-popular" : "glass-card"
                }`}
              >
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4 min-w-0">
                    {srv.image_url ? (
                      <img
                        src={getOptimizedCloudinaryUrl(srv.image_url, {
                          width: 220,
                          height: 160,
                          crop: "fill",
                        })}
                        alt={srv.title}
                        className="h-20 w-24 shrink-0 rounded-2xl border border-white/10 object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-slate-500">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-white">
                          {srv.title}
                        </h2>
                        {srv.is_popular && (
                          <Badge variant="cyan">
                            <Flame className="h-3 w-3" />
                            Más popular
                          </Badge>
                        )}
                        <Badge variant={srv.is_active ? "emerald" : "slate"}>
                          {srv.is_active ? "Activo" : "Inactivo"}
                        </Badge>
                        {activeVariantsCount === 0 && (
                          <Badge variant="amber">
                            Sin variantes activas (oculto al público)
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-slate-300">
                        {srv.description || "Sin descripción."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMoveService(idx, -1)}
                      title="Subir orden"
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === services.length - 1}
                      onClick={() => void handleMoveService(idx, 1)}
                      title="Bajar orden"
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickToggle(srv, "is_popular")}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        srv.is_popular
                          ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {srv.is_popular ? "Quitar popular" : "Marcar popular"}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickToggle(srv, "is_active")}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      {srv.is_active ? "Desactivar" : "Activar"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditService(srv)}
                      aria-label="Editar servicio"
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteServiceTarget(srv)}
                      aria-label="Eliminar servicio"
                      className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Variantes */}
                <div className="border-t border-white/10 bg-black/30 px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(srv.id)}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white"
                    >
                      <Layers className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Variantes ({variants.length})</span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openCreateVariant(srv)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Agregar variante</span>
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-3 space-y-2">
                      {variants.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
                          Este servicio aún no tiene variantes. Agregá al menos una
                          con su precio y moneda.
                        </p>
                      ) : (
                        variants.map((variant) => (
                          <div
                            key={variant.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 sm:flex-row sm:items-center"
                          >
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-sm font-medium text-white">
                                {variant.name}
                              </span>
                              {variant.duration && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">
                                  <Clock className="h-3 w-3 text-cyan-400" />
                                  {variant.duration}
                                </span>
                              )}
                              <span className="text-sm font-bold text-cyan-300">
                                {formatDualPrices(variant.price_usd, variant.price_ars)}
                              </span>
                              <Badge
                                variant={variant.is_active ? "emerald" : "slate"}
                              >
                                {variant.is_active ? "Activa" : "Inactiva"}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleToggleVariantActive(variant)
                                }
                                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
                              >
                                {variant.is_active ? "Desactivar" : "Activar"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditVariant(srv, variant)}
                                aria-label="Editar variante"
                                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteVariantTarget(variant)}
                                aria-label="Eliminar variante"
                                className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear/Editar Servicio */}
      <Modal
        open={serviceModalOpen}
        onClose={() => !sSaving && setServiceModalOpen(false)}
        title={editingService ? "Editar servicio" : "Nuevo servicio"}
      >
        <form onSubmit={(e) => void handleSaveService(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Nombre del servicio *
            </label>
            <input
              type="text"
              required
              value={sTitle}
              onChange={(e) => setSTitle(e.target.value)}
              placeholder="Ej: Videos personalizados"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Descripción
            </label>
            <textarea
              rows={3}
              value={sDescription}
              onChange={(e) => setSDescription(e.target.value)}
              placeholder="Explicá qué incluye este servicio..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {/* Imagen opcional */}
          <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Imagen opcional del servicio
              </span>
              {editingService?.image_url && (
                <button
                  type="button"
                  onClick={() => setDeleteServiceImageTarget(editingService)}
                  className="text-xs text-rose-300 hover:underline"
                >
                  Quitar imagen actual
                </button>
              )}
            </div>

            <input
              ref={serviceFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => setSImageFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />

            <div className="mt-2.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => serviceFileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {sImageFile
                    ? sImageFile.name
                    : editingService?.image_url
                      ? "Reemplazar imagen"
                      : "Subir imagen"}
                </span>
              </button>
              {sUploadProgress > 0 && (
                <span className="text-xs text-cyan-300">{sUploadProgress}%</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Orden
              </label>
              <input
                type="number"
                value={sOrder}
                onChange={(e) => setSOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between self-end rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-slate-200">
              <span>Más popular</span>
              <input
                type="checkbox"
                checked={sPopular}
                onChange={(e) => setSPopular(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between self-end rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-slate-200">
              <span>Activo</span>
              <input
                type="checkbox"
                checked={sActive}
                onChange={(e) => setSActive(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={sSaving}
              onClick={() => setServiceModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
            >
              {sSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Guardar servicio</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Crear/Editar Variante */}
      <Modal
        open={variantModalOpen}
        onClose={() => !vSaving && setVariantModalOpen(false)}
        title={editingVariant ? "Editar variante" : "Nueva variante"}
        description={
          variantParentService
            ? `Servicio: ${variantParentService.title}`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleSaveVariant(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Nombre de la variante *
            </label>
            <input
              type="text"
              required
              value={vName}
              onChange={(e) => setVName(e.target.value)}
              placeholder="Ej: 5 minutos / Pack completo"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Duración opcional
            </label>
            <input
              type="text"
              value={vDuration}
              onChange={(e) => setVDuration(e.target.value)}
              placeholder="Ej: 5 minutos, 30 días..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Precio (USD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={vPriceUsd}
                onChange={(e) => setVPriceUsd(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Precio (ARS) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={vPriceArs}
                onChange={(e) => setVPriceArs(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Moneda de referencia *
            </label>
            <input
              type="text"
              list="currency-options"
              required
              maxLength={6}
              value={vCurrency}
              onChange={(e) => setVCurrency(e.target.value.toUpperCase())}
              placeholder="USD"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm uppercase text-white focus:border-cyan-400 focus:outline-none"
            />
            <datalist id="currency-options">
              {COMMON_CURRENCIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-slate-400">
              Se usa para el &quot;Desde&quot; del catálogo y el mensaje de consulta.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Orden
              </label>
              <input
                type="number"
                value={vOrder}
                onChange={(e) => setVOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between self-end rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-slate-200">
              <span>Activa</span>
              <input
                type="checkbox"
                checked={vActive}
                onChange={(e) => setVActive(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={vSaving}
              onClick={() => setVariantModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={vSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
            >
              {vSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Guardar variante</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteServiceTarget)}
        onClose={() => setDeleteServiceTarget(null)}
        onConfirm={handleConfirmDeleteService}
        loading={confirmLoading}
        title="¿Eliminar servicio completo?"
        description={`Se eliminará "${deleteServiceTarget?.title ?? ""}", todas sus variantes y su imagen en Cloudinary si tuviera una.`}
        confirmText="Eliminar servicio"
      />

      <ConfirmModal
        open={Boolean(deleteServiceImageTarget)}
        onClose={() => setDeleteServiceImageTarget(null)}
        onConfirm={handleConfirmDeleteServiceImage}
        loading={confirmLoading}
        title="¿Eliminar imagen del servicio?"
        description="La imagen se eliminará permanentemente de Cloudinary."
        confirmText="Eliminar imagen"
      />

      <ConfirmModal
        open={Boolean(deleteVariantTarget)}
        onClose={() => setDeleteVariantTarget(null)}
        onConfirm={handleConfirmDeleteVariant}
        loading={confirmLoading}
        title="¿Eliminar variante?"
        description={`Se eliminará la variante "${deleteVariantTarget?.name ?? ""}".`}
        confirmText="Eliminar"
      />
    </AdminGuard>
  );
}
