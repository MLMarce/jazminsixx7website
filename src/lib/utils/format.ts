import type { ServiceVariant, ServiceWithVariants } from "@/types/database";

export function formatPrice(price: number, currency: string): string {
  const numeric = Number(price);
  if (!Number.isFinite(numeric)) return `0 ${currency}`;

  const upper = (currency || "USD").toUpperCase();
  const formattedNumber = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numeric);

  return `${formattedNumber} ${upper}`;
}

/**
 * Formatea ambos precios de una variante (ARS y USD) en una sola cadena.
 * Útil para mostrar el precio dual en tarjetas, selectores y mensajes.
 */
export function formatDualPrices(priceUsd: number, priceArs: number): string {
  return `${formatPrice(priceArs, "ARS")} / ${formatPrice(priceUsd, "USD")}`;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

/**
 * Ordenamiento y filtrado oficial de servicios públicos:
 * 1. Excluir servicios inactivos.
 * 2. Filtrar variantes activas y ordenarlas de menor a mayor precio.
 * 3. Excluir servicios sin variantes activas.
 * 4. Servicios populares primero.
 * 5. Dentro de cada grupo, ordenar por precio mínimo de sus variantes activas (ascendente).
 */
export function preparePublicServices(
  services: ServiceWithVariants[],
): Array<ServiceWithVariants & { minPrice: number }> {
  const prepared = services
    .filter((service) => service.is_active)
    .map((service) => {
      const activeVariants: ServiceVariant[] = (service.service_variants ?? [])
        .filter((variant) => variant.is_active)
        .sort((a, b) => {
          const priceDiff = Number(a.price_ars) - Number(b.price_ars);
          if (priceDiff !== 0) return priceDiff;
          return a.sort_order - b.sort_order;
        });

      const minPrice =
        activeVariants.length > 0 ? Number(activeVariants[0].price_ars) : Infinity;

      return {
        ...service,
        service_variants: activeVariants,
        minPrice,
      };
    })
    .filter((service) => service.service_variants.length > 0);

  prepared.sort((a, b) => {
    if (a.is_popular !== b.is_popular) {
      return a.is_popular ? -1 : 1;
    }
    if (a.minPrice !== b.minPrice) {
      return a.minPrice - b.minPrice;
    }
    return a.sort_order - b.sort_order;
  });

  return prepared;
}

export function buildContactLinkWithMessage(
  platform: string,
  baseUrl: string,
  message: string,
): string {
  const trimmed = baseUrl.trim();
  const encoded = encodeURIComponent(message);
  const lowerPlatform = platform.toLowerCase();

  try {
    const parsed = new URL(trimmed);
    if (
      lowerPlatform === "whatsapp" ||
      parsed.hostname.includes("wa.me") ||
      parsed.hostname.includes("whatsapp.com")
    ) {
      parsed.searchParams.set("text", message);
      return parsed.toString();
    }

    if (
      lowerPlatform === "telegram" ||
      parsed.hostname === "t.me" ||
      parsed.hostname.endsWith(".t.me")
    ) {
      // Para enlaces directos de usuario (t.me/usuario), ?text= prellena el mensaje en clientes compatibles
      if (!parsed.pathname.includes("/+") && !parsed.pathname.includes("/joinchat")) {
        parsed.searchParams.set("text", message);
        return parsed.toString();
      }
    }
  } catch {
    return trimmed;
  }

  void encoded;
  return trimmed;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }

  if (typeof document !== "undefined") {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  }

  return false;
}
