"use client";

import React, { useRef, useState } from "react";
import {
  Coins,
  CreditCard,
  Edit2,
  Loader2,
  Plus,
  QrCode,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Badge } from "@/components/ui/Badge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { usePaymentMethods } from "@/hooks/useAdminModules";
import { useToast } from "@/contexts/ToastContext";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import { isValidHttpUrl } from "@/lib/utils/format";
import {
  createPaymentMethod,
  deletePaymentMethod,
  removePaymentMethodQr,
  updatePaymentMethod,
  upsertPaymentMethodQr,
} from "@/lib/services/payments";
import type {
  CryptoConfig,
  MercadoPagoConfig,
  PayPalConfig,
  PaymentConfiguration,
  PaymentMethodType,
  PaymentMethodWithImages,
} from "@/types/database";

type TabFilter = "all" | PaymentMethodType;

export default function AdminPaymentsPage() {
  const { profile } = useAuth();
  const { methods, loading, error, reload } = usePaymentMethods();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<TabFilter>("all");

  // Modal crear/editar método
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethodWithImages | null>(null);
  const [type, setType] = useState<PaymentMethodType>("paypal");
  const [label, setLabel] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  // Campos PayPal
  const [ppEmail, setPpEmail] = useState("");
  const [ppUrl, setPpUrl] = useState("");

  // Campos Mercado Pago
  const [mpAlias, setMpAlias] = useState("");
  const [mpIdentifier, setMpIdentifier] = useState("");

  // Campos Crypto
  const [cryptoCoin, setCryptoCoin] = useState("");
  const [cryptoNetwork, setCryptoNetwork] = useState("");
  const [cryptoAddress, setCryptoAddress] = useState("");
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrProgress, setQrProgress] = useState(0);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);

  // Confirmaciones
  const [deleteMethodTarget, setDeleteMethodTarget] =
    useState<PaymentMethodWithImages | null>(null);
  const [deleteQrTargetId, setDeleteQrTargetId] = useState<string | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Subida directa de QR desde tarjeta
  const [uploadingQrForId, setUploadingQrForId] = useState<string | null>(null);
  const quickQrInputRef = useRef<HTMLInputElement | null>(null);
  const [quickQrTarget, setQuickQrTarget] =
    useState<PaymentMethodWithImages | null>(null);

  const filteredMethods =
    activeTab === "all"
      ? methods
      : methods.filter((m) => m.type === activeTab);

  const openCreate = (defaultType: PaymentMethodType) => {
    setEditing(null);
    setType(defaultType);
    setLabel(
      defaultType === "paypal"
        ? "PayPal"
        : defaultType === "mercadopago"
          ? "Mercado Pago"
          : "Billetera Crypto",
    );
    setIsActive(true);
    setSortOrder(methods.length + 1);
    setPpEmail("");
    setPpUrl("");
    setMpAlias("");
    setMpIdentifier("");
    setCryptoCoin("");
    setCryptoNetwork("");
    setCryptoAddress("");
    setQrFile(null);
    setQrProgress(0);
    setModalOpen(true);
  };

  const openEdit = (method: PaymentMethodWithImages) => {
    setEditing(method);
    setType(method.type);
    setLabel(method.label);
    setIsActive(method.is_active);
    setSortOrder(method.sort_order);

    const cfg = method.configuration ?? {};
    setPpEmail((cfg as PayPalConfig).email ?? "");
    setPpUrl((cfg as PayPalConfig).payment_url ?? "");
    setMpAlias((cfg as MercadoPagoConfig).alias ?? "");
    setMpIdentifier((cfg as MercadoPagoConfig).identifier ?? "");
    setCryptoCoin((cfg as CryptoConfig).coin_name ?? "");
    setCryptoNetwork((cfg as CryptoConfig).network ?? "");
    setCryptoAddress((cfg as CryptoConfig).wallet_address ?? "");
    setQrFile(null);
    setQrProgress(0);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!label.trim()) {
      toast.error("El nombre del método es obligatorio.");
      return;
    }

    let configuration: PaymentConfiguration = {};

    if (type === "paypal") {
      if (!ppEmail.trim() && !ppUrl.trim()) {
        toast.error("Ingresá un email de PayPal o una URL de pago.");
        return;
      }
      if (ppUrl.trim() && !isValidHttpUrl(ppUrl)) {
        toast.error("La URL de pago de PayPal debe comenzar con https:// o http://.");
        return;
      }
      configuration = {
        email: ppEmail.trim() || undefined,
        payment_url: ppUrl.trim() || undefined,
      };
    } else if (type === "mercadopago") {
      if (!mpAlias.trim()) {
        toast.error("El alias de Mercado Pago es obligatorio.");
        return;
      }
      configuration = {
        alias: mpAlias.trim(),
        identifier: mpIdentifier.trim() || undefined,
      };
    } else if (type === "crypto") {
      if (!cryptoCoin.trim() || !cryptoNetwork.trim() || !cryptoAddress.trim()) {
        toast.error("Completá criptomoneda, red y dirección de billetera.");
        return;
      }
      configuration = {
        coin_name: cryptoCoin.trim(),
        network: cryptoNetwork.trim(),
        wallet_address: cryptoAddress.trim(),
      };
    }

    setSaving(true);
    try {
      let targetMethod: PaymentMethodWithImages | null = editing;

      if (editing) {
        const updated = await updatePaymentMethod(editing.id, {
          label,
          is_active: isActive,
          sort_order: Number(sortOrder) || 0,
          configuration,
        });
        targetMethod = {
          ...updated,
          payment_method_images: editing.payment_method_images,
        };
      } else {
        const created = await createPaymentMethod(profile.id, {
          type,
          label,
          is_active: isActive,
          sort_order: Number(sortOrder) || 0,
          configuration,
        });
        targetMethod = { ...created, payment_method_images: [] };
      }

      if (type === "crypto" && qrFile && targetMethod) {
        const res = await upsertPaymentMethodQr(
          profile.id,
          targetMethod,
          qrFile,
          setQrProgress,
        );
        if (res.cleanupWarning) {
          toast.info("QR actualizado con aviso", res.cleanupWarning);
        }
      }

      toast.success(
        editing ? "Método de pago actualizado" : "Método de pago creado",
      );
      setModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "No se pudo guardar el método de pago",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setSaving(false);
      setQrProgress(0);
    }
  };

  const handleToggleActive = async (method: PaymentMethodWithImages) => {
    try {
      await updatePaymentMethod(method.id, { is_active: !method.is_active });
      await reload();
      toast.success(
        method.is_active ? "Método desactivado" : "Método activado",
      );
    } catch (err) {
      toast.error(
        "Error al actualizar estado",
        err instanceof Error ? err.message : "",
      );
    }
  };

  const handleQuickQrFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !quickQrTarget || !profile) return;

    setUploadingQrForId(quickQrTarget.id);
    try {
      const res = await upsertPaymentMethodQr(profile.id, quickQrTarget, file);
      if (res.cleanupWarning) {
        toast.info("QR guardado con aviso", res.cleanupWarning);
      } else {
        toast.success("Código QR actualizado en Cloudinary");
      }
      await reload();
    } catch (err) {
      toast.error(
        "Error al subir QR",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setUploadingQrForId(null);
      setQuickQrTarget(null);
    }
  };

  const handleConfirmDeleteMethod = async () => {
    if (!deleteMethodTarget) return;
    setConfirmLoading(true);
    try {
      await deletePaymentMethod(deleteMethodTarget);
      toast.success("Método de pago eliminado");
      setDeleteMethodTarget(null);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar método",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleConfirmDeleteQr = async () => {
    if (!deleteQrTargetId) return;
    setConfirmLoading(true);
    try {
      await removePaymentMethodQr(deleteQrTargetId);
      toast.success("Imagen QR eliminada de Cloudinary");
      setDeleteQrTargetId(null);
      setModalOpen(false);
      await reload();
    } catch (err) {
      toast.error(
        "Error al eliminar QR",
        err instanceof Error ? err.message : "",
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <AdminGuard
      title="Métodos de pago"
      description="Administrá PayPal, Mercado Pago y múltiples billeteras cripto con código QR."
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              openCreate(activeTab === "all" ? "crypto" : activeTab)
            }
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar método</span>
          </button>
        </div>
      }
    >
      <input
        ref={quickQrInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => void handleQuickQrFileChange(e)}
        className="hidden"
      />

      {/* Pestañas + accesos rápidos */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "paypal", label: "PayPal" },
              { id: "mercadopago", label: "Mercado Pago" },
              { id: "crypto", label: "Criptomonedas" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "border-cyan-400 bg-cyan-400 text-slate-950"
                    : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCreate("paypal")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/40"
          >
            <CreditCard className="h-3.5 w-3.5 text-sky-300" />
            <span>+ PayPal</span>
          </button>
          <button
            type="button"
            onClick={() => openCreate("mercadopago")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/40"
          >
            <Wallet className="h-3.5 w-3.5 text-cyan-300" />
            <span>+ Mercado Pago</span>
          </button>
          <button
            type="button"
            onClick={() => openCreate("crypto")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/40"
          >
            <Coins className="h-3.5 w-3.5 text-emerald-300" />
            <span>+ Billetera Crypto</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-3xl" />
          <Skeleton className="h-56 rounded-3xl" />
          <Skeleton className="h-56 rounded-3xl" />
        </div>
      ) : filteredMethods.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Wallet className="h-10 w-10 text-slate-500" />
          <h2 className="mt-4 text-lg font-semibold text-white">
            No hay métodos de pago en esta categoría
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Agregá una cuenta de PayPal, Mercado Pago o una billetera cripto.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredMethods.map((method) => {
            const qrImage = method.payment_method_images?.[0] ?? null;

            return (
              <div
                key={method.id}
                className="glass-card flex flex-col justify-between gap-4 rounded-3xl p-5"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Badge variant="cyan">
                      {method.type === "paypal"
                        ? "PayPal"
                        : method.type === "mercadopago"
                          ? "Mercado Pago"
                          : "Criptomoneda"}
                    </Badge>
                    <Badge variant={method.is_active ? "emerald" : "slate"}>
                      {method.is_active ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>

                  <h3 className="text-lg font-bold text-white">{method.label}</h3>

                  {method.type === "paypal" && (
                    <div className="mt-2 space-y-1 text-xs text-slate-300">
                      {(method.configuration as PayPalConfig).email && (
                        <p className="break-all">
                          Email:{" "}
                          <span className="text-white">
                            {(method.configuration as PayPalConfig).email}
                          </span>
                        </p>
                      )}
                      {(method.configuration as PayPalConfig).payment_url && (
                        <p className="break-all">
                          URL:{" "}
                          <span className="text-cyan-300">
                            {(method.configuration as PayPalConfig).payment_url}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  {method.type === "mercadopago" && (
                    <div className="mt-2 space-y-1 text-xs text-slate-300">
                      <p className="break-all">
                        Alias:{" "}
                        <span className="font-mono font-semibold text-cyan-300">
                          {(method.configuration as MercadoPagoConfig).alias}
                        </span>
                      </p>
                      {(method.configuration as MercadoPagoConfig).identifier && (
                        <p>
                          Identificador:{" "}
                          {(method.configuration as MercadoPagoConfig).identifier}
                        </p>
                      )}
                    </div>
                  )}

                  {method.type === "crypto" && (
                    <div className="mt-3 space-y-3">
                      <div className="space-y-1 text-xs text-slate-300">
                        <p>
                          Moneda:{" "}
                          <strong className="text-white">
                            {(method.configuration as CryptoConfig).coin_name}
                          </strong>{" "}
                          · Red:{" "}
                          <strong className="text-cyan-300">
                            {(method.configuration as CryptoConfig).network}
                          </strong>
                        </p>
                        <p className="break-all rounded-xl border border-white/10 bg-black/40 p-2 font-mono text-[11px] text-slate-200">
                          {(method.configuration as CryptoConfig).wallet_address}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                        {qrImage ? (
                          <img
                            src={getOptimizedCloudinaryUrl(qrImage.image_url, {
                              width: 160,
                              height: 160,
                              crop: "fit",
                            })}
                            alt="QR"
                            className="h-14 w-14 rounded-lg bg-white p-1 object-contain"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-white/15 text-slate-500">
                            <QrCode className="h-5 w-5" />
                          </div>
                        )}

                        <div className="flex flex-1 flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={uploadingQrForId === method.id}
                            onClick={() => {
                              setQuickQrTarget(method);
                              quickQrInputRef.current?.click();
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
                          >
                            {uploadingQrForId === method.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>{qrImage ? "Cambiar QR" : "Subir QR"}</span>
                          </button>

                          {qrImage && (
                            <button
                              type="button"
                              onClick={() => setDeleteQrTargetId(qrImage.id)}
                              className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                            >
                              Quitar QR
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(method)}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    {method.is_active ? "Desactivar" : "Activar"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(method)}
                      aria-label="Editar método"
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteMethodTarget(method)}
                      aria-label="Eliminar método"
                      className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear/Editar Método */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? "Editar método de pago" : "Nuevo método de pago"}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          {!editing && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tipo de método
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PaymentMethodType)}
                className="w-full rounded-xl border border-white/10 bg-[#04070d] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="paypal">PayPal</option>
                <option value="mercadopago">Mercado Pago</option>
                <option value="crypto">Criptomoneda</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Nombre visible del método *
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: PayPal Internacional, USDT TRC20..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {type === "paypal" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email o usuario de PayPal
                </label>
                <input
                  type="text"
                  value={ppEmail}
                  onChange={(e) => setPpEmail(e.target.value)}
                  placeholder="pagos@ejemplo.com"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  URL de pago (PayPal.me) opcional
                </label>
                <input
                  type="url"
                  value={ppUrl}
                  onChange={(e) => setPpUrl(e.target.value)}
                  placeholder="https://paypal.me/tuusuario"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </>
          )}

          {type === "mercadopago" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Alias de Mercado Pago *
                </label>
                <input
                  type="text"
                  required
                  value={mpAlias}
                  onChange={(e) => setMpAlias(e.target.value)}
                  placeholder="mi.alias.mp"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nombre identificador opcional
                </label>
                <input
                  type="text"
                  value={mpIdentifier}
                  onChange={(e) => setMpIdentifier(e.target.value)}
                  placeholder="Ej: Cuenta ARS / Titular"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </>
          )}

          {type === "crypto" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Criptomoneda *
                  </label>
                  <input
                    type="text"
                    required
                    value={cryptoCoin}
                    onChange={(e) => setCryptoCoin(e.target.value)}
                    placeholder="Ej: USDT, BTC, ETH"
                    className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Red / Blockchain *
                  </label>
                  <input
                    type="text"
                    required
                    value={cryptoNetwork}
                    onChange={(e) => setCryptoNetwork(e.target.value)}
                    placeholder="Ej: TRC20, BEP20, ERC20"
                    className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Dirección de billetera *
                </label>
                <input
                  type="text"
                  required
                  value={cryptoAddress}
                  onChange={(e) => setCryptoAddress(e.target.value)}
                  placeholder="Pegá la dirección exacta de recepción"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5">
                <p className="mb-2 text-xs font-medium text-slate-300">
                  Imagen QR de la billetera (Cloudinary)
                </p>
                <input
                  ref={qrInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => setQrFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => qrInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {qrFile
                        ? qrFile.name
                        : editing?.payment_method_images?.length
                          ? "Reemplazar QR"
                          : "Subir imagen QR"}
                    </span>
                  </button>
                  {qrProgress > 0 && (
                    <span className="text-xs text-cyan-300">{qrProgress}%</span>
                  )}
                </div>
              </div>
            </>
          )}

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

            <label className="flex cursor-pointer items-center justify-between self-end rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-slate-200">
              <span>Activo</span>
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
              disabled={saving}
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
              <span>Guardar método</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteMethodTarget)}
        onClose={() => setDeleteMethodTarget(null)}
        onConfirm={handleConfirmDeleteMethod}
        loading={confirmLoading}
        title="¿Eliminar método de pago?"
        description={`Se eliminará "${deleteMethodTarget?.label ?? ""}" y cualquier imagen QR asociada en Cloudinary.`}
        confirmText="Eliminar método"
      />

      <ConfirmModal
        open={Boolean(deleteQrTargetId)}
        onClose={() => setDeleteQrTargetId(null)}
        onConfirm={handleConfirmDeleteQr}
        loading={confirmLoading}
        title="¿Eliminar imagen QR?"
        description="El código QR se eliminará permanentemente de Cloudinary."
        confirmText="Eliminar QR"
      />
    </AdminGuard>
  );
}
