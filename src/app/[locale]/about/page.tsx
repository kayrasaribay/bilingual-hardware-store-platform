import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/public/breadcrumb";
import { SiteShell } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { isLocaleCode, otherLocale } from "@/lib/i18n/locales";
import { aboutPath, homePath } from "@/lib/routes";
import { getSiteSettingsView } from "@/server/settings/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  return buildPublicMetadata({
    locale,
    path: aboutPath(locale),
    alternatePath: aboutPath(otherLocale(locale)),
    title: getDictionary(locale).about.title,
  });
}

/**
 * Hakkımızda sayfası (şartname 14).
 * İçerik yönetim panelinden iki dilde düzenlenir. Kullanıcı girdisi düz metin
 * olarak gösterilir; zengin metin desteği eklenirse izin verilen etiketlerle
 * sınırlandırılmalıdır (şartname 14).
 */
export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const { settings, tr, en } = await getSiteSettingsView();
  const translation = locale === "tr" ? tr : en;
  const content = translation.aboutContent || translation.shortDescription;

  return (
    <SiteShell locale={locale} alternatePath={aboutPath(otherLocale(locale))}>
      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          { label: dictionary.about.title },
        ]}
      />

      <h1 className="text-2xl font-semibold">{dictionary.about.title}</h1>

      <div className="mt-4 max-w-3xl space-y-4">
        {content === "" ? (
          <p className="text-sm text-foreground-muted">{dictionary.about.empty}</p>
        ) : (
          <p className="whitespace-pre-line text-foreground-muted">{content}</p>
        )}

        {settings.serviceAreas.length > 0 ? (
          <section>
            <h2 className="text-lg font-semibold">{dictionary.contact.serviceArea}</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {settings.serviceAreas.map((area) => (
                <li
                  key={area}
                  className="rounded-full border border-border px-3 py-1 text-sm text-foreground-muted"
                >
                  {area}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </SiteShell>
  );
}
