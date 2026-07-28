import Link from "next/link";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { LocaleCode } from "@/lib/i18n/locales";
import type { OpeningHours } from "@/server/settings/opening-hours";
import { WEEK_DAYS } from "@/server/settings/opening-hours";

/**
 * Halka açık alt bilgi (şartname 8.2).
 * Tüm bilgiler site ayarlarından okunur; kaynak koda hiçbir işletme bilgisi
 * yazılmaz (şartname 48.3).
 */
type SiteFooterProps = {
  locale: LocaleCode;
  dictionary: Dictionary;
  companyName: string;
  shortDescription: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  openingHours: OpeningHours;
  quickLinks: { label: string; href: string }[];
  categoryLinks: { label: string; href: string }[];
  socialLinks: { label: string; url: string }[];
};

export function SiteFooter({
  dictionary,
  companyName,
  shortDescription,
  address,
  phone,
  whatsappNumber,
  email,
  openingHours,
  quickLinks,
  categoryLinks,
  socialLinks,
}: SiteFooterProps) {
  return (
    <footer className="mt-12 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-4">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold">{companyName}</h2>
          {shortDescription !== "" ? (
            <p className="text-sm text-foreground-muted">{shortDescription}</p>
          ) : null}
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold">{dictionary.footer.quickLinks}</h2>
          <ul className="space-y-1 text-sm">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold">{dictionary.footer.categories}</h2>
          {categoryLinks.length === 0 ? (
            <p className="text-sm text-foreground-muted">—</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {categoryLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold">{dictionary.footer.contact}</h2>
          <ul className="space-y-1 text-sm text-foreground-muted">
            {address !== "" ? <li>{address}</li> : null}
            {phone !== "" ? (
              <li>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:underline">
                  {phone}
                </a>
              </li>
            ) : null}
            {whatsappNumber !== "" ? <li>WhatsApp: {whatsappNumber}</li> : null}
            {email !== "" ? (
              <li>
                <a href={`mailto:${email}`} className="hover:underline">
                  {email}
                </a>
              </li>
            ) : null}
          </ul>

          <h3 className="pt-2 text-sm font-semibold">{dictionary.contact.openingHours}</h3>
          <ul className="space-y-0.5 text-sm text-foreground-muted">
            {WEEK_DAYS.map((day) => {
              const value = openingHours[day];

              return (
                <li key={day} className="flex justify-between gap-3">
                  <span>{dictionary.days[day]}</span>
                  <span>
                    {value.isClosed || value.open === null || value.close === null
                      ? dictionary.contact.closed
                      : `${value.open} – ${value.close}`}
                  </span>
                </li>
              );
            })}
          </ul>

          {socialLinks.length > 0 ? (
            <>
              <h3 className="pt-2 text-sm font-semibold">{dictionary.footer.followUs}</h3>
              <ul className="flex flex-wrap gap-3 text-sm">
                {socialLinks.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </div>

      <div className="border-t border-border px-4 py-4 text-center text-xs text-foreground-muted">
        {`© ${new Date().getFullYear()} ${companyName}. ${dictionary.footer.rightsSuffix}`}
      </div>
    </footer>
  );
}
