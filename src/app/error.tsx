"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { PublicErrorPage } from "@/components/public/error-page";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { DEFAULT_LOCALE, isLocaleCode } from "@/lib/i18n/locales";
import { reportError } from "@/lib/error-reporting";

/**
 * Halka açık sayfalarda beklenmeyen hata (şartname 32.2).
 *
 * Kullanıcıya yığın izi veya teknik ayrıntı gösterilmez; hata izleme
 * adaptörüne iletilir. `digest` değeri destek başvurusunda kullanılır
 * (şartname 32.3, 32.4).
 */
export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const segment = pathname.split("/")[1] ?? "";
  const locale = isLocaleCode(segment) ? segment : DEFAULT_LOCALE;
  const dictionary = getDictionary(locale);

  useEffect(() => {
    reportError(error, { scope: "public", digest: error.digest });
  }, [error]);

  return (
    <PublicErrorPage
      locale={locale}
      variant="server"
      reference={error.digest}
      retryButton={
        <button
          type="button"
          onClick={reset}
          className="rounded border border-border px-4 py-2 text-sm"
        >
          {dictionary.errors.retry}
        </button>
      }
    />
  );
}
