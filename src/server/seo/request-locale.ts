import { headers } from "next/headers";

import { DEFAULT_LOCALE, isLocaleCode, type LocaleCode } from "@/lib/i18n/locales";

/**
 * İsteğin dilini okur (şartname 7.1, 32.2).
 *
 * `not-found.tsx` gibi dosyalar dinamik parametreleri okuyamaz; ara katman dil
 * kodunu `x-locale` başlığıyla taşır. Başlık yoksa varsayılan dile düşülür.
 */
export async function getRequestLocale(): Promise<LocaleCode> {
  try {
    const value = (await headers()).get("x-locale");

    return value !== null && isLocaleCode(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}
