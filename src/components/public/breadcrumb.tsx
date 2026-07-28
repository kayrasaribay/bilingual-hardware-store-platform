import Link from "next/link";

import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Ekmek kırıntısı (şartname 8.4).
 * Son madde bağlantı değildir ve geçerli sayfayı belirtir.
 */
type BreadcrumbProps = {
  dictionary: Dictionary;
  items: { label: string; href?: string }[];
};

export function Breadcrumb({ dictionary, items }: BreadcrumbProps) {
  return (
    <nav aria-label={dictionary.breadcrumb.label} className="mb-4 text-sm text-foreground-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1">
            {index > 0 ? <span aria-hidden="true">›</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-foreground">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
