"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LOCALE_LABELS, otherLocale, type LocaleCode } from "@/lib/i18n/locales";

/**
 * Halka açık üst bilgi (şartname 8.1).
 *
 * Mobilde menü çekmece biçiminde açılır; kapalıyken klavyeyle gezilemez.
 * Dil seçici, sayfanın diğer dildeki adresine gider (şartname 20.5); adresi
 * sayfa hesaplar, burada yalnızca gösterilir.
 */
type SiteHeaderProps = {
  locale: LocaleCode;
  dictionary: Dictionary;
  companyName: string;
  logoMediaId: string | null;
  phone: string;
  whatsappUrl: string | null;
  links: { label: string; href: string }[];
  alternatePath: string;
};

export function SiteHeader({
  locale,
  dictionary,
  companyName,
  logoMediaId,
  phone,
  whatsappUrl,
  links,
  alternatePath,
}: SiteHeaderProps) {
  const [isOpen, setOpen] = useState(false);
  const menuId = useId();
  const other = otherLocale(locale);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href={`/${locale}`} className="flex min-w-0 items-center gap-2">
          {logoMediaId ? (
            /* Logo her sayfanın ilk görünümündedir; öncelikli yüklenir.
               Sabit yükseklik sayfa kaymasını engeller (şartname 26.2). */
            <Image
              src={`/api/media/${logoMediaId}`}
              alt={companyName}
              width={128}
              height={36}
              priority
              className="h-9 w-auto max-w-32 object-contain"
            />
          ) : (
            <span className="truncate font-semibold">{companyName}</span>
          )}
        </Link>

        <nav
          aria-label={dictionary.nav.mainMenu}
          className="ml-auto hidden items-center gap-1 md:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded px-3 py-2 text-sm hover:bg-surface-muted"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href={alternatePath}
            hrefLang={other}
            aria-label={dictionary.nav.languageSwitcher}
            className="rounded border border-border px-2 py-1.5 text-sm"
          >
            {LOCALE_LABELS[other]}
          </Link>

          {phone !== "" ? (
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              className="hidden rounded border border-border px-3 py-1.5 text-sm sm:inline-block"
            >
              {dictionary.actions.call}
            </a>
          ) : null}

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="hidden rounded bg-accent px-3 py-1.5 text-sm text-accent-foreground sm:inline-block"
            >
              {dictionary.actions.whatsapp}
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={isOpen}
            aria-controls={menuId}
            className="rounded border border-border px-3 py-1.5 text-sm md:hidden"
          >
            {dictionary.nav.openMenu}
          </button>
        </div>
      </div>

      {isOpen ? (
        <button
          type="button"
          aria-label={dictionary.nav.closeMenu}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      ) : null}

      {/* Kapalıyken ekran dışına kaydırmak yetmez; görünürlük de kapatılır ki
          menü klavyeyle gezilemesin. */}
      <div
        id={menuId}
        className={`fixed inset-y-0 right-0 z-40 flex w-72 max-w-[85vw] flex-col border-l border-border bg-surface transition-transform duration-200 md:hidden ${
          isOpen ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold">{dictionary.nav.mainMenu}</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded border border-border px-2 py-1 text-sm"
          >
            {dictionary.nav.closeMenu}
          </button>
        </div>

        <nav aria-label={dictionary.nav.mainMenu} className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded px-3 py-2 text-sm hover:bg-surface-muted"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
