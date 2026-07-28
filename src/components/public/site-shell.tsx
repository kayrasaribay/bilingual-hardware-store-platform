import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import { toPrismaLocale, type LocaleCode } from "@/lib/i18n/locales";
import {
  aboutPath,
  brandsPath,
  bulkPurchasePath,
  catalogPath,
  categoryPath,
  contactPath,
  homePath,
} from "@/lib/routes";
import { getPublicCategoryTree } from "@/server/public/catalog";
import { parseOpeningHours } from "@/server/settings/opening-hours";
import { socialLinksSchema } from "@/server/settings/schemas";
import { getSiteSettingsView } from "@/server/settings/service";

import { MobileContactBar } from "./mobile-contact-bar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/**
 * Halka açık sayfaların ortak çerçevesi (şartname 8).
 *
 * Dil seçicinin hedefi sayfaya göre değiştiği için (şartname 20.5) her sayfa
 * kendi `alternatePath` değerini verir; bu yüzden çerçeve layout yerine
 * sayfalardan kullanılır.
 */
type SiteShellProps = {
  locale: LocaleCode;
  alternatePath: string;
  children: React.ReactNode;
};

/**
 * Genel WhatsApp bağlantısı (şartname 8.1).
 *
 * Ürüne özel mesaj yalnızca ürün sayfasında üretilir; buradaki bağlantı
 * sade bağlantıdır. Numara geçersizse `null` döner ve düğme gösterilmez.
 */
export function whatsappLink(whatsappNumber: string): string | null {
  return buildWhatsappUrl(whatsappNumber);
}

export async function SiteShell({ locale, alternatePath, children }: SiteShellProps) {
  const dictionary = getDictionary(locale);
  const prismaLocale = toPrismaLocale(locale);

  const [{ settings, tr, en }, categories] = await Promise.all([
    getSiteSettingsView(),
    getPublicCategoryTree(prismaLocale),
  ]);

  const translation = locale === "tr" ? tr : en;
  const social = socialLinksSchema.safeParse(settings.socialLinks);

  const navLinks = [
    { label: dictionary.nav.home, href: homePath(locale) },
    { label: dictionary.nav.products, href: catalogPath(locale) },
    { label: dictionary.nav.brands, href: brandsPath(locale) },
    { label: dictionary.nav.about, href: aboutPath(locale) },
    { label: dictionary.nav.contact, href: contactPath(locale) },
  ];

  // Toplu alım sayfası şartname 8.1'deki üst bilgi listesinde yoktur; alt
  // bilgideki hızlı bağlantılara eklenir (şartname 8.2).
  const quickLinks = [
    ...navLinks,
    { label: dictionary.forms.bulkTitle, href: bulkPurchasePath(locale) },
  ];

  const socialLinks = social.success
    ? [
        { label: "Instagram", url: social.data.instagram },
        { label: "Facebook", url: social.data.facebook },
        { label: "YouTube", url: social.data.youtube },
        { label: "LinkedIn", url: social.data.linkedin },
        ...social.data.other.map((item) => ({ label: item.label, url: item.url })),
      ].filter((item): item is { label: string; url: string } => item.url !== null)
    : [];

  return (
    <div lang={locale} className="flex min-h-screen flex-col">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
      >
        {dictionary.nav.skipToContent}
      </a>

      <SiteHeader
        locale={locale}
        dictionary={dictionary}
        companyName={settings.companyName}
        logoMediaId={settings.logoMediaId}
        phone={settings.phone}
        whatsappUrl={whatsappLink(settings.whatsappNumber)}
        links={navLinks}
        alternatePath={alternatePath}
      />

      <main id="icerik" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>

      <SiteFooter
        locale={locale}
        dictionary={dictionary}
        companyName={settings.companyName}
        shortDescription={translation.shortDescription}
        address={settings.address}
        phone={settings.phone}
        whatsappNumber={settings.whatsappNumber}
        email={settings.email}
        openingHours={parseOpeningHours(settings.openingHours)}
        quickLinks={quickLinks}
        categoryLinks={categories.slice(0, 6).map((category) => ({
          label: category.name,
          href: categoryPath(locale, category.slug),
        }))}
        socialLinks={socialLinks}
      />

      <MobileContactBar
        dictionary={dictionary}
        phone={settings.phone}
        whatsappUrl={whatsappLink(settings.whatsappNumber)}
        mapPlaceUrl={settings.mapPlaceUrl}
      />
    </div>
  );
}
