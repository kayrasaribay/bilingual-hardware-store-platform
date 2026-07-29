import Image from "next/image";
import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { LocaleCode } from "@/lib/i18n/locales";
import { productPath } from "@/lib/routes";
import type { PublicProductCard } from "@/server/public/catalog";

/**
 * Ürün kartı (şartname 10.5).
 *
 * Kartta fiyat, sepete ekle, indirim, kargo ve yıldız puanı bulunmaz
 * (şartname 3.3, 10.5).
 */
type ProductCardProps = {
  locale: LocaleCode;
  dictionary: Dictionary;
  product: PublicProductCard;
  defaultImageMediaId: string | null;
};

/** Stok etiketinin rengi; "Stokta Yok" dikkat çekici olmamalıdır. */
function stockTone(status: PublicProductCard["stockStatus"]) {
  if (status === "IN_STOCK") return "positive" as const;
  if (status === "LIMITED_STOCK") return "warning" as const;
  if (status === "OUT_OF_STOCK") return "muted" as const;
  return "neutral" as const;
}

export function ProductCard({
  locale,
  dictionary,
  product,
  defaultImageMediaId,
}: ProductCardProps) {
  const imageId = product.mainImageMediaId ?? defaultImageMediaId;
  const href = productPath(locale, product.categorySlug, product.slug);

  return (
    <article className="flex flex-col rounded-card border border-border bg-surface">
      <Link href={href} className="block" tabIndex={-1} aria-hidden="true">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-t-card bg-surface-muted">
          {imageId ? (
            /* Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez.
               Sabit oranlı kutu içinde `fill` kullanıldığı için sayfa kaymaz
               (şartname 23.3, 26.2). */
            <Image
              src={`/api/media/${imageId}`}
              alt={product.mainImageAlt}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-contain"
            />
          ) : (
            <span className="p-4 text-center text-xs text-foreground-muted">
              {dictionary.product.noImage}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="text-sm font-medium">
          <Link href={href} className="hover:underline">
            {product.name}
          </Link>
        </h3>

        <p className="text-xs text-foreground-muted">
          {product.brandName ? `${product.brandName} · ` : ""}
          {product.categoryName}
        </p>

        <StatusBadge
          label={dictionary.stock[product.stockStatus]}
          tone={stockTone(product.stockStatus)}
        />

        <Link href={href} className="mt-auto pt-2 text-sm underline">
          {dictionary.actions.viewDetails}
        </Link>
      </div>
    </article>
  );
}
