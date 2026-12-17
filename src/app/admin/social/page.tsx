"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit2,
  ExternalLink,
  Loader2,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Badge } from "@/components/ui/Badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  SocialIcon,
  getPlatformDisplayName,
} from "@/components/shared/SocialIcon";
import { useAuth } from "@/hooks/useAuth";
import { useSocialLinks } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import { isValidHttpUrl } from "@/lib/utils/format";
import {
  createSocialLink,
  deleteSocialLink,
  updateSocialLink,
} from "@/lib/services/social";
import type { SocialLink } from "@/types/database";

const PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "telegram", label: "Telegram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "x", label: "X / Twitter" },
  { value: "tiktok", label: "TikTok" },
  { value: "onlyfans", label: "OnlyFans" },
  { value: "custom", label: "Enlace personalizado" },
];

export default function AdminSocialPage() {
  const { profile } = useAuth();
  const { links, loading, error, reload } = useSocialLinks();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SocialLink | null>(null);
  const [platform, setPlatform] = useState("instagram");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SocialLink | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setPlatform("instagram");
    setLabel("");
    setUrl("");
    setIsActive(true);
    setSortOrder(links.length + 1);
    setModalOpen(true);
  };

  const openEdit = (item: SocialLink) => {
    setEditing(item);
    setPlatform(item.platform);
    setLabel(item.label ?? "");
    setUrl(item.url);
    setIsActive(item.is_active);
    setSortOrder(item.sort_order);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (!isValidHttpUrl(url)) {
      toast.error(
        "URL inválida",
        "Debe comenzar con https:// o http:// y tener formato válido.",
      );
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateSocialLink(editing.id, {
          platform,
          label: label || null,
          url,
          is_active: isActive,
          sort_order: Number(sortOrder) || 0,
        });
        toast.success("Red social actualizada");
      } else {
        await createSocialLink(profile.id, {
          platform,
          label: label || null,
          url,
          is_active: isActive,
          sort_order: Number(sortOrder) || 0,
        });
        toast.success("Red social agregada");
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "No se pudo guardar",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: SocialLink) => {
    try {
      await updateSocialLink(item.id, { is_active: !item.is_active });
      await reload();
      toast.success(
        item.is_active ? "Red desactivada" : "Red activada",
      );
    } catch (err) {
      toast.error(
        "Error al actualizar estado",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= links.length) return;

    const current = links[index];
    const neighbor = links[targetIdx];
    try {
      await Promise.all([
        updateSocialLink(current.id, { sort_order: targetIdx + 1 }),
        updateSocialLink(neighbor.id, { sort_order: index + 1 }),
      ]);
      await reload();
    } catch (err) {
      toast.error(
        "Error al reordenar",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSocialLink(deleteTarget.id);
      toast.success("Enlace eliminado");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminGuard
      title="Redes sociales"
      description="Administrá los canales sociales y de contacto mostrados en tu landing."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva red</span>
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      ) : links.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Share2 className="h-10 w-10 text-slate-500" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            Sin redes configuradas
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Agregá Instagram, Telegram, WhatsApp u otros enlaces de contacto.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar primera red</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((item, idx) => (
            <div
              key={item.id}
              className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
                  <SocialIcon platform={item.platform} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-white">
                      {item.label?.trim() || getPlatformDisplayName(item.platform)}
                    </p>
                    <Badge variant={item.is_active ? "emerald" : "slate"}>
                      {item.is_active ? "Activa" : "Oculta"}
                    </Badge>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs text-slate-400 hover:text-cyan-300"
                  >
                    <span className="truncate">{item.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void handleMove(idx, -1)}
                  title="Subir orden"
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === links.length - 1}
                  onClick={() => void handleMove(idx, 1)}
                  title="Bajar orden"
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleActive(item)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  {item.is_active ? "Desactivar" : "Activar"}
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label="Editar red"
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  <Edit2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label="Eliminar red"
                  className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar red social" : "Nueva red social"}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Plataforma
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#04070d] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              {PLATFORMS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Nombre o etiqueta visible (opcional)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Instagram Oficial, Telegram VIP..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              URL completa *
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://instagram.com/tuusuario"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Orden
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between self-end rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs font-medium text-slate-200">
              <span>Visible</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Guardar</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="¿Eliminar red social?"
        description={`Se eliminará "${deleteTarget?.label || deleteTarget?.platform || ""}" de tu perfil público.`}
        confirmText="Eliminar"
      />
    </AdminGuard>
  );
}
