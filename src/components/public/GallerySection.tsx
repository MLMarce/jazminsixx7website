"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, ImageIcon, X } from "lucide-react";
import { getOptimizedCloudinaryUrl } from "@/lib/cloudinary/urls";
import type { GalleryItem } from "@/types/database";

interface GallerySectionProps {
  items: GalleryItem[];
}

const PAGE_SIZE = 12;

export function GallerySection({ items }: GallerySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.category?.trim()) {
        unique.add(item.category.trim());
      }
    });
    return ["Todas", ...Array.from(unique)];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "Todas") return items;
    return items.filter(
      (item) => (item.category?.trim() || "") === selectedCategory,
    );
  }, [items, selectedCategory]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleItems.length < filteredItems.length;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setLightboxIndex(null);
  }, [selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length,
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length,
        );
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxIndex, filteredItems.length]);

  const activePhoto =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  return (
    <section id="galeria" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: "var(--brand-primary)" }}
            >
              Portfolio Visual
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Galería exclusiva
            </h2>
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = cat === selectedCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? "text-slate-950 font-semibold"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--brand-primary)",
                            borderColor: "var(--brand-primary)",
                          }
                        : undefined
                    }
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center rounded-2xl p-12 text-center">
            <ImageIcon className="h-10 w-10 text-slate-500" />
            <p className="mt-3 text-sm text-slate-300">
              Aún no hay fotografías publicadas en esta categoría.
            </p>
          </div>
        ) : (
          <>
            <div className="columns-2 gap-4 space-y-4 sm:columns-3 lg:columns-4">
              {visibleItems.map((item, idx) => {
                const thumbUrl = getOptimizedCloudinaryUrl(item.image_url, {
                  width: 720,
                  quality: "auto:good",
                });

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  >
                    <img
                      src={thumbUrl}
                      alt={item.alt_text || "Fotografía de galería"}
                      loading="lazy"
                      className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <span className="truncate text-xs font-medium text-white">
                        {item.category || "Ver foto"}
                      </span>
                      <span className="rounded-lg bg-black/60 p-1.5 text-cyan-300 backdrop-blur-md">
                        <Expand className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="rounded-xl border border-white/15 bg-white/[0.05] px-6 py-2.5 text-sm font-medium text-white hover:border-cyan-400/40 hover:bg-white/[0.1] transition-colors"
                >
                  Cargar más fotografías ({filteredItems.length - visibleItems.length} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visor de fotografía"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Cerrar visor"
            className="absolute top-4 right-4 z-20 rounded-full border border-white/15 bg-black/60 p-2.5 text-white hover:bg-white/15 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          {filteredItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredItems.length) %
                      filteredItems.length,
                  )
                }
                aria-label="Foto anterior"
                className="absolute left-3 z-20 rounded-full border border-white/15 bg-black/60 p-3 text-white hover:bg-white/15 transition-colors sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                }
                aria-label="Foto siguiente"
                className="absolute right-3 z-20 rounded-full border border-white/15 bg-black/60 p-3 text-white hover:bg-white/15 transition-colors sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="flex max-h-[88vh] max-w-5xl flex-col items-center">
            <img
              src={getOptimizedCloudinaryUrl(activePhoto.image_url, {
                width: 1440,
                quality: "auto:best",
              })}
              alt={activePhoto.alt_text || "Fotografía ampliada"}
              className="max-h-[78vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            <div className="mt-3 flex items-center gap-4 text-xs text-slate-300">
              {activePhoto.category && (
                <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-cyan-300">
                  {activePhoto.category}
                </span>
              )}
              <span>
                {lightboxIndex + 1} / {filteredItems.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
