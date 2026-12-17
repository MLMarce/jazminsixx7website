"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useProfile } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import {
  removeProfileAvatar,
  replaceProfileAvatar,
  updateOwnerProfile,
} from "@/lib/services/profile";

export default function AdminProfilePage() {
  const { profile, refreshProfile } = useProfile();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [availabilityText, setAvailabilityText] = useState("Disponible");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setDescription(profile.description);
    setAvailabilityText(profile.availability_text || "Disponible");
    setIsAvailable(profile.is_available);
    setIsActive(profile.is_active);
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!name.trim()) {
      toast.error("El nombre artístico es obligatorio.");
      return;
    }

    setSaving(true);
    try {
      await updateOwnerProfile(profile.id, {
        name,
        description,
        availability_text: availabilityText,
        is_available: isAvailable,
        is_active: isActive,
      });
      await refreshProfile();
      toast.success(
        "Perfil actualizado",
        "Los cambios ya se reflejan en tu landing pública.",
      );
    } catch (err) {
      toast.error(
        "Error al guardar perfil",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !profile) return;

    setUploadingAvatar(true);
    setUploadProgress(0);
    try {
      const result = await replaceProfileAvatar(profile, file, setUploadProgress);
      await refreshProfile();
      if (result.cleanupWarning) {
        toast.info("Foto actualizada con aviso", result.cleanupWarning);
      } else {
        toast.success("Foto de perfil actualizada");
      }
    } catch (err) {
      toast.error(
        "Error al subir foto",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setUploadingAvatar(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!profile) return;
    setRemovingAvatar(true);
    try {
      await removeProfileAvatar(profile.id);
      await refreshProfile();
      toast.success("Foto de perfil eliminada");
      setConfirmRemoveAvatar(false);
    } catch (err) {
      toast.error(
        "No se pudo eliminar la foto",
        err instanceof Error ? err.message : "Intentá nuevamente.",
      );
    } finally {
      setRemovingAvatar(false);
    }
  };

  const avatarSrc = getOptimizedCloudinaryUrl(profile?.avatar_url, {
    width: 400,
    height: 400,
    crop: "fill",
    gravity: "face",
  });

  return (
    <AdminGuard
      title="Mi perfil"
      description="Administrá tu identidad pública, fotografía principal y estado de publicación."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Formulario principal */}
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="glass-card space-y-6 rounded-3xl p-6 lg:col-span-3"
        >
          {/* Fotografía */}
          <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-cyan-400/40 bg-slate-900">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={name || "Avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-cyan-300">
                  {name?.[0]?.toUpperCase() || "M"}
                </div>
              )}
              {uploadingAvatar && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-xs font-semibold text-cyan-300">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="mt-1">{uploadProgress}%</span>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <h2 className="text-sm font-semibold text-white">
                Fotografía de perfil
              </h2>
              <p className="text-xs text-slate-400">
                Se sube directamente a Cloudinary (JPG, PNG, WEBP o AVIF, máx. 10 MB).
                Al reemplazarla, la anterior se elimina automáticamente.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => void handleAvatarChange(e)}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {profile?.avatar_url ? "Cambiar fotografía" : "Subir fotografía"}
                  </span>
                </button>

                {profile?.avatar_url && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => setConfirmRemoveAvatar(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Eliminar foto</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Nombre artístico *
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Jazmin Sixx"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-description"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Descripción breve (Hero)
            </label>
            <textarea
              id="profile-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Presentate ante tus visitantes..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="availability-text"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Texto de disponibilidad
              </label>
              <input
                id="availability-text"
                type="text"
                value={availabilityText}
                onChange={(e) => setAvailabilityText(e.target.value)}
                placeholder="Disponible hoy"
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-end gap-2.5">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs font-medium text-slate-200">
                <span>Indicador disponible (verde)</span>
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-black/40 p-4">
            <div>
              <p className="text-sm font-medium text-white">
                Perfil publicado públicamente
              </p>
              <p className="text-xs text-slate-400">
                Si lo desactivás, los visitantes verán un aviso de perfil pausado.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-5 w-5 accent-cyan-400"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Guardar cambios</span>
            </button>
          </div>
        </form>

        {/* Vista previa en vivo */}
        <aside className="lg:col-span-2">
          <div className="glass-card sticky top-24 rounded-3xl p-6 text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Vista previa del Hero
            </p>
            <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-cyan-400/50 bg-slate-900">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-bold text-cyan-300">
                  {name?.[0]?.toUpperCase() || "M"}
                </div>
              )}
            </div>

            <div className="mt-3 flex justify-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  isAvailable
                    ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                    : "border-slate-500/35 bg-slate-800 text-slate-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAvailable ? "bg-emerald-400" : "bg-slate-400"
                  }`}
                />
                {availabilityText || "Disponible"}
              </span>
            </div>

            <h3 className="mt-4 inline-flex items-center gap-1.5 text-2xl font-bold text-white">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>{name || "Tu nombre artístico"}</span>
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {description || "Tu descripción pública aparecerá aquí."}
            </p>
            {!isActive && (
              <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-200">
                Estado actual: oculto al público
              </p>
            )}
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmRemoveAvatar}
        onClose={() => setConfirmRemoveAvatar(false)}
        onConfirm={handleRemoveAvatar}
        loading={removingAvatar}
        title="¿Eliminar fotografía de perfil?"
        description="Se eliminará permanentemente de Cloudinary y de tu perfil público."
        confirmText="Eliminar fotografía"
      />
    </AdminGuard>
  );
}
