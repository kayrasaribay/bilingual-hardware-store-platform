import { notFound } from "next/navigation";

import { submitBulkInquiryAction } from "@/app/[locale]/inquiry-actions";
import { Breadcrumb } from "@/components/public/breadcrumb";
import { InquirySection } from "@/components/public/inquiry-section";
import { SiteShell } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { isLocaleCode, otherLocale } from "@/lib/i18n/locales";
import { bulkPurchasePath, homePath } from "@/lib/routes";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  return buildPublicMetadata({
    locale,
    path: bulkPurchasePath(locale),
    alternatePath: bulkPurchasePath(otherLocale(locale)),
    title: getDictionary(locale).forms.bulkTitle,
    description: getDictionary(locale).forms.bulkIntro,
  });
}

/**
 * Toplu alım / kurumsal talep sayfası (şartname 7.2, 16.1).
 *
 * Form alanları ve dosya politikası servisten gelir; sayfa yalnızca çerçeveyi
 * ve açıklama metnini sağlar.
 */
export default async function BulkPurchasePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  return (
    <SiteShell locale={locale} alternatePath={bulkPurchasePath(otherLocale(locale))}>
      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          { label: dictionary.forms.bulkTitle },
        ]}
      />

      <h1 className="text-2xl font-semibold">{dictionary.forms.bulkTitle}</h1>
      <p className="mt-2 max-w-3xl text-sm text-foreground-muted">{dictionary.forms.bulkIntro}</p>

      <div className="mt-6 max-w-3xl">
        <InquirySection
          kind="bulk"
          locale={locale}
          dictionary={dictionary}
          action={submitBulkInquiryAction.bind(null, locale)}
        />
      </div>
    </SiteShell>
  );
}
