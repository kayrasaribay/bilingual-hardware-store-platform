import { notFound } from "next/navigation";

import { isLocaleCode, LOCALE_CODES } from "@/lib/i18n/locales";
import { getSiteSettings } from "@/server/settings/service";

/**
 * Dil segmenti (şartname 7.1). Tanınmayan dil kodu 404 verir.
 * Sayfa çerçevesi (üst/alt bilgi) `SiteShell` bileşeninden gelir; dil seçici
 * her sayfada farklı bir adrese gittiği için burada değil sayfalarda kurulur.
 */
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  const settings = await getSiteSettings();
  const translation = settings.translations.find(
    (item) => item.locale === (locale === "tr" ? "TR" : "EN"),
  );

  return {
    title: {
      default: translation?.defaultSeoTitle || settings.companyName,
      template: `%s | ${settings.companyName}`,
    },
    description: translation?.defaultSeoDescription || translation?.shortDescription || undefined,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  return children;
}
