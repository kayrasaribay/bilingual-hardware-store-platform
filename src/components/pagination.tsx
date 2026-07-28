import Link from "next/link";

/**
 * Sayfalama (şartname 18.3).
 * Bağlantılar mevcut filtreleri koruyacak biçimde üretilir.
 */
type PaginationProps = {
  page: number;
  pageCount: number;
  /** Sayfa dışında gösterilecek özet metin (dile göre değişir). */
  summary: string;
  previousLabel: string;
  nextLabel: string;
  label: string;
  /** Verilen sayfa için adres üretir. */
  hrefFor: (page: number) => string;
};

export function Pagination({
  page,
  pageCount,
  summary,
  previousLabel,
  nextLabel,
  label,
  hrefFor,
}: PaginationProps) {
  if (pageCount <= 1) {
    return <p className="text-sm text-foreground-muted">{summary}</p>;
  }

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-foreground-muted">{summary}</p>

      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={hrefFor(page - 1)}
            rel="prev"
            className="rounded border border-border px-3 py-1.5"
          >
            {previousLabel}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded border border-border px-3 py-1.5 opacity-40"
          >
            {previousLabel}
          </span>
        )}

        {page < pageCount ? (
          <Link
            href={hrefFor(page + 1)}
            rel="next"
            className="rounded border border-border px-3 py-1.5"
          >
            {nextLabel}
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded border border-border px-3 py-1.5 opacity-40"
          >
            {nextLabel}
          </span>
        )}
      </div>
    </nav>
  );
}
