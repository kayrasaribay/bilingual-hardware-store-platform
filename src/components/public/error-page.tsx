import Link from "next/link";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { DEFAULT_LOCALE, type LocaleCode } from "@/lib/i18n/locales";
import { catalogPath, contactPath, homePath } from "@/lib/routes";

/**
 * Halka açık hata sayfalarının ortak gövdesi (şartname 32.2).
 *
 * Metinler iki dilde sözlükten gelir. Teknik ayrıntı, yığın izi veya
 * veritabanı hatası hiçbir zaman gösterilmez (şartname 29.4).
 *
 * Bileşen site ayarlarına ve veritabanına erişmez: hata sayfası, veritabanı
 * erişilemediğinde de çalışabilmelidir.
 */
type ErrorPageProps = {
  locale?: LocaleCode;
  variant: "notFound" | "forbidden" | "server";
  /** Destek başvurusunda kullanılacak istek kimliği (şartname 32.3). */
  reference?: string;
  /** 500 sayfasında yeniden deneme; istemci bileşeninden geçirilir. */
  retryButton?: React.ReactNode;
};

export function PublicErrorPage({
  locale = DEFAULT_LOCALE,
  variant,
  reference,
  retryButton,
}: ErrorPageProps) {
  const dictionary = getDictionary(locale);
  const texts = dictionary.errors;

  const title =
    variant === "notFound"
      ? texts.notFoundTitle
      : variant === "forbidden"
        ? texts.forbiddenTitle
        : texts.serverTitle;

  const description =
    variant === "notFound"
      ? texts.notFoundText
      : variant === "forbidden"
        ? texts.forbiddenText
        : texts.serverText;

  const status = variant === "notFound" ? "404" : variant === "forbidden" ? "403" : "500";

  return (
    <main
      lang={locale}
      className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center"
    >
      <p className="text-sm font-medium text-foreground-muted">{status}</p>
      <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
      <p className="text-foreground-muted">{description}</p>

      {reference ? (
        <p className="text-sm text-foreground-muted">
          {texts.referenceLabel} <span className="font-mono">{reference}</span>
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {retryButton}

        <Link
          href={homePath(locale)}
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          {texts.backHome}
        </Link>

        <Link href={catalogPath(locale)} className="rounded border border-border px-4 py-2 text-sm">
          {texts.browseProducts}
        </Link>

        <Link href={contactPath(locale)} className="rounded border border-border px-4 py-2 text-sm">
          {texts.contactUs}
        </Link>
      </div>
    </main>
  );
}
