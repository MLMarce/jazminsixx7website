"use client";

import React, { useState } from "react";
import {
  Check,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  QrCode,
  Wallet,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import { copyTextToClipboard } from "@/lib/utils/format";
import { useToast } from "@/contexts/ToastContext";
import type {
  CryptoConfig,
  MercadoPagoConfig,
  PayPalConfig,
  PaymentMethodWithImages,
} from "@/types/database";

interface PaymentMethodsSectionProps {
  methods: PaymentMethodWithImages[];
}

export function PaymentMethodsSection({ methods }: PaymentMethodsSectionProps) {
  const toast = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrPreview, setQrPreview] = useState<{
    title: string;
    subtitle?: string;
    url: string;
  } | null>(null);

  if (methods.length === 0) return null;

  const paypalMethods = methods.filter((m) => m.type === "paypal");
  const mpMethods = methods.filter((m) => m.type === "mercadopago");
  const cryptoMethods = methods.filter((m) => m.type === "crypto");

  const handleCopy = async (id: string, value: string, label: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedId(id);
      toast.success(`${label} copiado`, value);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } else {
      toast.error("No se pudo copiar al portapapeles.");
    }
  };

  return (
    <section id="pagos" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: "var(--brand-primary)" }}
          >
            Información de Pagos
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Métodos de pago aceptados
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400">
            Realizá tu transferencia por el medio que prefieras y enviá el
            comprobante por mensaje directo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* PayPal */}
          {paypalMethods.map((method) => {
            const cfg = (method.configuration ?? {}) as PayPalConfig;
            const href =
              cfg.payment_url?.trim() ||
              (cfg.email ? `mailto:${cfg.email.trim()}` : "");

            return (
              <div
                key={method.id}
                className="glass-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-500/10 text-sky-300">
                      <CreditCard className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                      PayPal
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{method.label}</h3>
                  {cfg.email && (
                    <p className="mt-2 break-all text-sm text-slate-300">
                      Cuenta: <span className="font-medium text-white">{cfg.email}</span>
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:brightness-110"
                      style={{ backgroundColor: "var(--brand-primary)" }}
                    >
                      <span>Ir a PayPal</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {cfg.email && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(method.id, cfg.email!, "Email de PayPal")
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors"
                    >
                      {copiedId === method.id ? (
                        <Check className="h-4 w-4 text-cyan-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      <span>Copiar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Mercado Pago */}
          {mpMethods.map((method) => {
            const cfg = (method.configuration ?? {}) as MercadoPagoConfig;
            return (
              <div
                key={method.id}
                className="glass-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                      Mercado Pago
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{method.label}</h3>
                  {cfg.identifier && (
                    <p className="mt-1 text-xs text-slate-400">{cfg.identifier}</p>
                  )}

                  {cfg.alias && (
                    <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-3">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">
                        Alias
                      </p>
                      <p className="mt-0.5 break-all font-mono text-sm font-semibold text-cyan-300">
                        {cfg.alias}
                      </p>
                    </div>
                  )}
                </div>

                {cfg.alias && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(method.id, cfg.alias, "Alias de Mercado Pago")
                    }
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors"
                  >
                    {copiedId === method.id ? (
                      <>
                        <Check className="h-4 w-4 text-cyan-300" />
                        <span>Alias copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copiar alias</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {/* Criptomonedas */}
          {cryptoMethods.map((method) => {
            const cfg = (method.configuration ?? {}) as CryptoConfig;
            const qrImage = method.payment_method_images?.[0] ?? null;
            const qrThumb = qrImage
              ? getOptimizedCloudinaryUrl(qrImage.image_url, {
                  width: 300,
                  height: 300,
                  crop: "fit",
                })
              : "";

            return (
              <div
                key={method.id}
                className="glass-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                      <Coins className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
                      {cfg.network || "Crypto"}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-white">
                        {cfg.coin_name || method.label}
                      </h3>
                      <p className="text-xs text-slate-400">{method.label}</p>
                    </div>

                    {qrThumb && (
                      <button
                        type="button"
                        onClick={() =>
                          setQrPreview({
                            title: `${cfg.coin_name || method.label} (${cfg.network || "Red"})`,
                            subtitle: cfg.wallet_address,
                            url: getOptimizedCloudinaryUrl(qrImage.image_url, {
                              width: 900,
                              quality: "auto:best",
                            }),
                          })
                        }
                        title="Ampliar código QR"
                        className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white p-1 transition-transform hover:scale-105"
                      >
                        <img
                          src={qrThumb}
                          alt={`QR ${method.label}`}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    )}
                  </div>

                  {cfg.wallet_address && (
                    <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-3">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">
                        Dirección de billetera
                      </p>
                      <p className="mt-0.5 break-all font-mono text-xs text-slate-200">
                        {cfg.wallet_address}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex gap-2">
                  {cfg.wallet_address && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          method.id,
                          cfg.wallet_address,
                          `Dirección ${cfg.coin_name || method.label}`,
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors"
                    >
                      {copiedId === method.id ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Copiada</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copiar dirección</span>
                        </>
                      )}
                    </button>
                  )}

                  {qrImage && (
                    <button
                      type="button"
                      onClick={() =>
                        setQrPreview({
                          title: `${cfg.coin_name || method.label} (${cfg.network || "Red"})`,
                          subtitle: cfg.wallet_address,
                          url: getOptimizedCloudinaryUrl(qrImage.image_url, {
                            width: 900,
                            quality: "auto:best",
                          }),
                        })
                      }
                      aria-label="Ver QR ampliado"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors"
                    >
                      <QrCode className="h-4 w-4" />
                      <span>QR</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal QR ampliado */}
      <Modal
        open={Boolean(qrPreview)}
        onClose={() => setQrPreview(null)}
        title={qrPreview?.title}
        description="Escaneá el código QR desde tu billetera verificando siempre la red."
        maxWidthClass="max-w-sm"
      >
        {qrPreview && (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-2xl border border-white/15 bg-white p-4">
              <img
                src={qrPreview.url}
                alt={qrPreview.title}
                className="h-64 w-64 object-contain"
              />
            </div>
            {qrPreview.subtitle && (
              <p className="w-full break-all rounded-xl border border-white/10 bg-black/50 p-3 text-center font-mono text-xs text-slate-300">
                {qrPreview.subtitle}
              </p>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
