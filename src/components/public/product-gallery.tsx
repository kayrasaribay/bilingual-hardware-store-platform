"use client";

import Image from "next/image";

import { useState } from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Ürün görsel galerisi (şartname 11.3).
 *
 * Bir ana görsel ve küçük önizlemeler bulunur; görsel oranı tutarlı bir
 * kapsayıcı içinde korunur. Yakınlaştırma isteğe bağlı olduğu için
 * eklenmemiştir.
 */
type ProductGalleryProps = {
  dictionary: Dictionary;
  images: { mediaAssetId: string; alt: string }[];
};

export function ProductGallery({ dictionary, images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = images[activeIndex] ?? images[0];

  if (!active) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-card border border-border bg-surface-muted text-sm text-foreground-muted">
        {dictionary.product.noImage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-card border border-border bg-surface">
        {/* Ürün sayfasının ilk görünümündeki görselidir; öncelikli yüklenir
            (şartname 26.1). Depolama anahtarı dışarı verilmez. */}
        <Image
          src={`/api/media/${active.mediaAssetId}`}
          alt={active.alt}
          fill
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-contain"
        />
      </div>

      {images.length > 1 ? (
        <ul aria-label={dictionary.product.gallery} className="flex flex-wrap gap-2">
          {images.map((image, index) => (
            <li key={image.mediaAssetId}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`${dictionary.product.showImage} ${index + 1}`}
                aria-current={index === activeIndex}
                className={`flex size-16 items-center justify-center overflow-hidden rounded border bg-surface ${
                  index === activeIndex ? "border-accent" : "border-border"
                }`}
              >
                <Image
                  src={`/api/media/${image.mediaAssetId}`}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
