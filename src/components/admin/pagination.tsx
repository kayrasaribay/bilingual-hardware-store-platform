import Link from "next/link";

/**
 * Sayfalama (şartname 18.3).
 * Bağlantılar mevcut filtreleri koruyacak biçimde üretilir.
 */
type PaginationProps = {
  page: number;
  pageCount: number;
  total: number;
  /** Verilen sayfa için adres üretir. */
  hrefFor: (page: number) => string;
};

export function Pagination({ page, pageCount, total, hrefFor }: PaginationProps) {
  if (pageCount <= 1) {
    return <p className="text-sm text-foreground-muted">Toplam {total} kayıt.</p>;
  }

  return (
    <nav
      aria-label="Sayfalama"
      className="flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <p className="text-foreground-muted">
        Toplam {total} kayıt · Sayfa {page} / {pageCount}
      </p>

      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={hrefFor(page - 1)}
            rel="prev"
            className="rounded border border-border px-3 py-1.5"
          >
            Önceki
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded border border-border px-3 py-1.5 opacity-40"
          >
            Önceki
          </span>
        )}

        {page < pageCount ? (
          <Link
            href={hrefFor(page + 1)}
            rel="next"
            className="rounded border border-border px-3 py-1.5"
          >
            Sonraki
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded border border-border px-3 py-1.5 opacity-40"
          >
            Sonraki
          </span>
        )}
      </div>
    </nav>
  );
}
