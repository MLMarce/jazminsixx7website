export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface CloudinaryTransformOptions {
  width?: number;
  height?: number;
  crop?: "fill" | "fit" | "limit" | "scale" | "thumb";
  gravity?: "auto" | "face" | "center";
  quality?: "auto" | "auto:good" | "auto:best" | "auto:eco";
}

export function validateImageFile(file: File): string | null {
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase())) {
    return `Formato no soportado (${file.name}). Usá JPG, PNG, WEBP o AVIF.`;
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return `La imagen "${file.name}" supera el límite permitido de 10 MB.`;
  }
  return null;
}

/**
 * Inserta transformaciones de entrega optimizada (f_auto, q_auto, dimensiones)
 * en URLs de Cloudinary sin alterar URLs externas no pertenecientes a Cloudinary.
 */
export function getOptimizedCloudinaryUrl(
  url: string | null | undefined,
  options: CloudinaryTransformOptions = {},
): string {
  if (!url) return "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }

  const parts: string[] = [
    "f_auto",
    `q_${options.quality ?? "auto:good"}`,
  ];

  if (options.width) parts.push(`w_${options.width}`);
  if (options.height) parts.push(`h_${options.height}`);
  if (options.crop) parts.push(`c_${options.crop}`);
  if (options.gravity) parts.push(`g_${options.gravity}`);

  const transformation = parts.join(",");
  return url.replace("/upload/", `/upload/${transformation}/`);
}
