"use client";

import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  Edit2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Square,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Badge } from "@/components/ui/Badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useGallery } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import {
  getOptimizedCloudinaryUrl,
  validateImageFile,
} from "@/lib/cloudinary/urls";
import {
  deleteGalleryItem,
  deleteGalleryItemsBatch,
  reorderGalleryItems,
  setGalleryCover,
  updateGalleryItem,
  uploadGalleryPhoto,
} from "@/lib/services/gallery";
import type { GalleryItem } from "@/types/database";

interface UploadQueueItem {
  id: string;
  fileName: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

export default function AdminGalleryPage() {
  const { profile } = useAuth();
  const { items, loading, error, reload } = useGallery();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [defaultCategory, setDefaultCategory] = useState("");
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Selección múltiple
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const selectedIdList = Object.keys(selectedIds).filter((id) => selectedIds[id]);

  // Edición de metadatos
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [editCategory, setEditCategory] = useState("");
  const [editAltText, setEditAltText] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Confirmaciones de borrado
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !profile) return;
    const files = Array.from(fileList);

    const initialQueue: UploadQueueItem[] = files.map((file, i) => ({
      id: `${Date.now()}-${i}`,
      fileName: file.name,
      progress: 0,
      status: "uploading",
    }));

    setUploadQueue(initialQueue);

    let nextOrder =
      items.length > 0
        ? Math.max(...items.map((it) => it.sort_order)) + 1
        : 1;

    let okCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const qId = initialQueue[i].id;

      const validationError = validateImageFile(file);
      if (validationError) {
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === qId
              ? { ...q, status: "error", error: validationError }
              : q,
          ),
        );
        continue;
      }

      try {
        await uploadGalleryPhoto(
          profile.id,
          file,
          {
            category: defaultCategory,
            sort_order: nextOrder++,
          },
          (pct) => {
            setUploadQueue((prev) =>
              prev.map((q) => (q.id === qId ? { ...q, progress: pct } : q)),
            );
          },
        );
        okCount++;
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === qId ? { ...q, progress: 100, status: "done" } : q,
          ),
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Error al subir fotografía.";
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === qId ? { ...q, status: "error", error: msg } : q,
          ),
        );
      }
    }

    if (okCount > 0) {
      toast.success(
        `${okCount} ${okCount === 1 ? "imagen subida" : "imágenes subidas"}`,
      );
      await reload();
    }
  };

  const openEditModal = (item: GalleryItem) => {
    setEditingItem(item);
    setEditCategory(item.category ?? "");
    setEditAltText(item.alt_text ?? "");
    setEditActive(item.is_active);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      await updateGalleryItem(editingItem.id, {
        category: editCategory || null,
        alt_text: editAltText || null,
        is_active: editActive,
      });
      toast.success("Fotografía actualizada");
      setEditingItem(null);
      await reload();
    } catch (err) {
      toast.error(
        "Error al actualizar",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (item: GalleryItem) => {
    try {
      await updateGalleryItem(item.id, { is_active: !item.is_active });
      await reload();
      toast.success(
        item.is_active ? "Foto ocultada" : "Foto visible en la landing",
      );
    } catch (err) {
      toast.error(
        "Error al actualizar",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleSetCover = async (item: GalleryItem) => {
    if (!profile) return;
    try {
      await setGalleryCover(profile.id, item.id);
      await reload();
      toast.success("Portada de galería actualizada");
    } catch (err) {
      toast.error(
        "No se pudo definir la portada",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    try {
      await reorderGalleryItems(
        reordered.map((it, idx) => ({ id: it.id, sort_order: idx + 1 })),
      );
      await reload();
    } catch (err) {
      toast.error(
        "Error al reordenar",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGalleryItem(deleteTarget.id);
      toast.success("Fotografía eliminada de Cloudinary y la base de datos");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        "No se pudo eliminar la fotografía",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBatchDelete = async () => {
    if (selectedIdList.length === 0) return;
    setDeleting(true);
    try {
      const result = await deleteGalleryItemsBatch(selectedIdList);
      if (result.failed === 0) {
        toast.success(`${result.succeeded} fotografías eliminadas`);
      } else {
        toast.info(
          "Eliminación parcial",
          `Eliminadas: ${result.succeeded}. Fallidas: ${result.failed}.`,
        );
      }
      setSelectedIds({});
      setBatchDeleteOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "Error en eliminación múltiple",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminGuard
      title="Galería fotográfica"
      description="Subí, organizá por categorías y gestioná las imágenes almacenadas en Cloudinary."
      actions={
        selectedIdList.length > 0 ? (
          <button
            type="button"
            onClick={() => setBatchDeleteOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 sm:text-sm"
          >
            <Trash2 className="h-4 w-4" />
            <span>Eliminar ({selectedIdList.length})</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Zona de subida */}
        <section className="glass-card rounded-3xl p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Subir nuevas fotografías
              </h2>
              <p className="text-xs text-slate-400">
                Subida directa y firmada a Cloudinary (JPG, PNG, WEBP, AVIF · máx. 10 MB c/u).
              </p>
            </div>
            <div className="w-full sm:w-64">
              <input
                type="text"
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value)}
                placeholder="Categoría opcional (ej: Editorial)"
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => {
              void processFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void processFiles(e.dataTransfer.files);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? "border-cyan-400 bg-cyan-500/10"
                : "border-white/15 bg-black/30 hover:border-cyan-400/50 hover:bg-white/[0.03]"
            }`}
          >
            <UploadCloud className="h-9 w-9 text-cyan-400" />
            <p className="mt-3 text-sm font-medium text-white">
              Arrastrá una o varias fotos acá, o hacé clic para seleccionar
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Las miniaturas y la entrega optimizada se generan automáticamente desde Cloudinary CDN.
            </p>
          </div>

          {/* Progreso de subida */}
          {uploadQueue.length > 0 && (
            <div className="mt-4 space-y-2">
              {uploadQueue.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/10 bg-black/40 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-200">
                      {q.fileName}
                    </span>
                    <span
                      className={
                        q.status === "error"
                          ? "text-rose-400"
                          : q.status === "done"
                            ? "text-emerald-400"
                            : "text-cyan-300"
                      }
                    >
                      {q.status === "error"
                        ? "Error"
                        : q.status === "done"
                          ? "Completada"
                          : `${q.progress}%`}
                    </span>
                  </div>
                  {q.status === "uploading" && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all"
                        style={{ width: `${q.progress}%` }}
                      />
                    </div>
                  )}
                  {q.error && (
                    <p className="mt-1 text-[11px] text-rose-300">{q.error}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* Listado de fotografías */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-12 text-center">
            <ImageIcon className="h-10 w-10 text-slate-500" />
            <p className="mt-3 text-sm text-slate-300">
              Todavía no subiste fotografías a la galería.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item, idx) => {
              const checked = Boolean(selectedIds[item.id]);
              return (
                <div
                  key={item.id}
                  className={`glass-card flex flex-col overflow-hidden rounded-2xl border transition-all ${
                    checked ? "border-cyan-400/70" : "border-white/10"
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-900">
                    <img
                      src={getOptimizedCloudinaryUrl(item.image_url, {
                        width: 560,
                        crop: "fill",
                        quality: "auto:good",
                      })}
                      alt={item.alt_text || "Foto de galería"}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />

                    {/* Checkbox de selección */}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      aria-label="Seleccionar fotografía"
                      className="absolute top-2.5 left-2.5 rounded-lg bg-black/70 p-1.5 text-white backdrop-blur-md hover:bg-black"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-cyan-400" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300" />
                      )}
                    </button>

                    <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                      {item.is_cover && (
                        <Badge variant="cyan">
                          <Star className="h-3 w-3" />
                          Portada
                        </Badge>
                      )}
                      <Badge variant={item.is_active ? "emerald" : "rose"}>
                        {item.is_active ? "Visible" : "Oculta"}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                    <div>
                      <p className="truncate text-xs font-semibold text-white">
                        {item.category || "Sin categoría"}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {item.alt_text || "Sin descripción"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void handleMove(idx, -1)}
                          title="Mover antes"
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1}
                          onClick={() => void handleMove(idx, 1)}
                          title="Mover después"
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleSetCover(item)}
                          title="Usar como portada"
                          className={`rounded-lg border p-1.5 ${
                            item.is_cover
                              ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                              : "border-white/10 bg-white/5 text-slate-300 hover:text-cyan-300"
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(item)}
                          title={item.is_active ? "Ocultar" : "Mostrar"}
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                        >
                          {item.is_active ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Editar detalles"
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Eliminar"
                          className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Editar Metadatos */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => !savingEdit && setEditingItem(null)}
        title="Editar fotografía"
      >
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Categoría
            </label>
            <input
              type="text"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              placeholder="Ej: Editorial, Backstage, Estudio..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Texto alternativo (SEO / accesibilidad)
            </label>
            <input
              type="text"
              value={editAltText}
              onChange={(e) => setEditAltText(e.target.value)}
              placeholder="Descripción breve de la imagen"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs text-slate-200">
            <span>Visible en la galería pública</span>
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditingItem(null)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
            >
              {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Guardar</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmSingleDelete}
        loading={deleting}
        title="¿Eliminar fotografía?"
        description="Se eliminará de Cloudinary CDN y de tu galería pública de forma permanente."
        confirmText="Eliminar fotografía"
      />

      <ConfirmModal
        open={batchDeleteOpen}
        onClose={() => setBatchDeleteOpen(false)}
        onConfirm={handleConfirmBatchDelete}
        loading={deleting}
        title={`¿Eliminar ${selectedIdList.length} fotografías?`}
        description="Todas las imágenes seleccionadas se eliminarán de Cloudinary y de la base de datos."
        confirmText="Eliminar seleccionadas"
      />
    </AdminGuard>
  );
}
