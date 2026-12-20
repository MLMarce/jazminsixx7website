"use client";

import React from "react";
import { Check, Copy, ExternalLink, MessageSquare } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  SocialIcon,
  getPlatformDisplayName,
} from "@/components/shared/SocialIcon";
import {
  buildContactLinkWithMessage,
  copyTextToClipboard,
  formatPrice,
} from "@/lib/utils/format";
import { useToast } from "@/contexts/ToastContext";
import { useVisitor } from "@/contexts/VisitorContext";
import type { ServiceVariant, ServiceWithVariants, SocialLink } from "@/types/database";

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
  profileName: string;
  socialLinks: SocialLink[];
  selectedService?: {
    service: ServiceWithVariants;
    variant: ServiceVariant;
  } | null;
}

export function ContactModal({
  open,
  onClose,
  profileName,
  socialLinks,
  selectedService,
}: ContactModalProps) {
  const toast = useToast();
  const { currency } = useVisitor();
  const visitorCurrency: "ARS" | "USD" = currency === "ARS" ? "ARS" : "USD";
  const [copied, setCopied] = React.useState(false);

  const message = selectedService
    ? `Hola ${profileName}! Me interesa consultar por el servicio "${selectedService.service.title}" — opción "${selectedService.variant.name}" (${
        selectedService.variant.duration
          ? `${selectedService.variant.duration}, `
          : ""
      }${formatPrice(
        visitorCurrency === "ARS"
          ? selectedService.variant.price_ars
          : selectedService.variant.price_usd,
        visitorCurrency,
      )}).`
    : `Hola ${profileName}! Quiero realizar una consulta sobre tus servicios disponibles.`;

  const handleCopyMessage = async () => {
    const ok = await copyTextToClipboard(message);
    if (ok) {
      setCopied(true);
      toast.success("Mensaje copiado", "Podés pegarlo directamente en el chat.");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("No se pudo copiar el mensaje.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        selectedService
          ? `Consultar: ${selectedService.service.title}`
          : `Contactar a ${profileName}`
      }
      description="Elegí tu canal preferido. Podés copiar el mensaje o abrir el enlace directo."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Mensaje sugerido
            </span>
            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
          <p className="text-sm leading-relaxed text-slate-200">{message}</p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Canales de contacto activos
          </p>

          {socialLinks.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-center text-sm text-slate-400">
              <MessageSquare className="mx-auto mb-2 h-6 w-6 text-slate-500" />
              Aún no hay canales de contacto configurados.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {socialLinks.map((link) => {
                const targetUrl = buildContactLinkWithMessage(
                  link.platform,
                  link.url,
                  message,
                );
                return (
                  <a
                    key={link.id}
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white hover:border-cyan-400/45 hover:bg-cyan-500/10 transition-all"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-cyan-400">
                        <SocialIcon platform={link.platform} className="h-4 w-4" />
                      </span>
                      <span>
                        {link.label?.trim() || getPlatformDisplayName(link.platform)}
                      </span>
                    </span>
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
