import Link from "next/link";
import { notFound } from "next/navigation";

import { submitContactInquiryAction } from "@/app/[locale]/inquiry-actions";
import { Breadcrumb } from "@/components/public/breadcrumb";
import { InquirySection } from "@/components/public/inquiry-section";
import { SiteShell, whatsappLink } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { isLocaleCode, otherLocale } from "@/lib/i18n/locales";
import { bulkPurchasePath, contactPath, homePath } from "@/lib/routes";
import { parseOpeningHours, WEEK_DAYS } from "@/server/settings/opening-hours";
import { getSiteSettingsView } from "@/server/settings/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  return buildPublicMetadata({
    locale,
    path: contactPath(locale),
    alternatePath: contactPath(otherLocale(locale)),
    title: getDictionary(locale).contact.title,
    description: getDictionary(locale).forms.contactIntro,
  });
}

/**
 * İletişim sayfası (şartname 15).
 * İletişim bilgileri, çalışma saatleri, harita ve genel iletişim formu
 * (şartname 15.1, 16.2) bir arada gösterilir.
 */
export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const { settings, tr, en } = await getSiteSettingsView();
  const translation = locale === "tr" ? tr : en;
  const openingHours = parseOpeningHours(settings.openingHours);
  const whatsappUrl = whatsappLink(settings.whatsappNumber);

  const rows = [
    settings.address !== "" ? { label: dictionary.contact.address, value: settings.address } : null,
    settings.phone !== ""
      ? {
          label: dictionary.contact.phone,
          value: settings.phone,
          href: `tel:${settings.phone.replace(/\s/g, "")}`,
        }
      : null,
    settings.secondaryPhone
      ? {
          label: dictionary.contact.secondaryPhone,
          value: settings.secondaryPhone,
          href: `tel:${settings.secondaryPhone.replace(/\s/g, "")}`,
        }
      : null,
    whatsappUrl
      ? { label: dictionary.contact.whatsapp, value: settings.whatsappNumber, href: whatsappUrl }
      : null,
    settings.email !== ""
      ? { label: dictionary.contact.email, value: settings.email, href: `mailto:${settings.email}` }
      : null,
  ].filter((row): row is { label: string; value: string; href?: string } => row !== null);

  return (
    <SiteShell locale={locale} alternatePath={contactPath(otherLocale(locale))}>
      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          { label: dictionary.contact.title },
        ]}
      />

      <h1 className="text-2xl font-semibold">{dictionary.contact.title}</h1>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <section className="space-y-6">
          <h2 className="sr-only">{settings.companyName}</h2>

          <dl className="space-y-3 text-sm">
            {rows.map((row) => (
              <div key={row.label}>
                <dt className="text-foreground-muted">{row.label}</dt>
                <dd className="font-medium">
                  {row.href ? (
                    <a
                      href={row.href}
                      target={row.href.startsWith("http") ? "_blank" : undefined}
                      rel={row.href.startsWith("http") ? "noreferrer noopener" : undefined}
                      className="hover:underline"
                    >
                      {row.value}
                    </a>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <section>
            <h2 className="text-lg font-semibold">{dictionary.contact.openingHours}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {WEEK_DAYS.map((day) => {
                const value = openingHours[day];
                const isClosed = value.isClosed || value.open === null || value.close === null;

                return (
                  <li key={day} className="flex justify-between gap-4 border-b border-border py-1">
                    <span>{dictionary.days[day]}</span>
                    <span className="text-foreground-muted">
                      {isClosed ? (
                        dictionary.contact.closed
                      ) : (
                        <>
                          {value.open} – {value.close}
                          {value.breakStart && value.breakEnd
                            ? ` · ${dictionary.contact.lunchBreak} ${value.breakStart} – ${value.breakEnd}`
                            : ""}
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {settings.primaryLocation !== "" || settings.serviceAreas.length > 0 ? (
            <section>
              <h2 className="text-lg font-semibold">{dictionary.contact.serviceArea}</h2>
              {translation.serviceAreaDescription !== "" ? (
                <p className="mt-1 text-sm text-foreground-muted">
                  {translation.serviceAreaDescription}
                </p>
              ) : null}
              {settings.serviceAreas.length > 0 ? (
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
              ) : null}
            </section>
          ) : null}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{dictionary.contact.map}</h2>

          {/* Harita yüklenemese bile adres ve yol tarifi kullanılabilir kalır
              (şartname 15.2). */}
          {settings.mapEmbedUrl ? (
            <iframe
              src={settings.mapEmbedUrl}
              title={dictionary.contact.map}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="aspect-video w-full rounded-card border border-border"
            />
          ) : (
            <p className="rounded-card border border-dashed border-border p-6 text-sm text-foreground-muted">
              {dictionary.contact.mapUnavailable}
            </p>
          )}

          {settings.mapPlaceUrl ? (
            <a
              href={settings.mapPlaceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-block rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
            >
              {dictionary.actions.directions}
            </a>
          ) : null}
        </section>
      </div>

      {/* Genel iletişim formu (şartname 15.1, 16.2). */}
      <section aria-labelledby="iletisim-formu" className="mt-10">
        <h2 id="iletisim-formu" className="text-lg font-semibold">
          {dictionary.forms.contactTitle}
        </h2>
        <p className="mt-1 text-sm text-foreground-muted">{dictionary.forms.contactIntro}</p>

        <div className="mt-4 max-w-3xl">
          <InquirySection
            kind="contact"
            locale={locale}
            dictionary={dictionary}
            action={submitContactInquiryAction.bind(null, locale)}
          />
        </div>

        <p className="mt-6 text-sm text-foreground-muted">
          {dictionary.forms.bulkLinkText}{" "}
          <Link href={bulkPurchasePath(locale)} className="underline">
            {dictionary.forms.bulkLinkAction}
          </Link>
        </p>
      </section>
    </SiteShell>
  );
}
