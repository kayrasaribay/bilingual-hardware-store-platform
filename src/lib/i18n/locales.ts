import type { Locale } from "@/generated/prisma/client";

/**
 * Dil kodları ve adres segmentleri (şartname 7.1, 7.2, 20.1).
 *
 * Adres satırında küçük harfli kod (`tr`, `en`) kullanılır; veritabanında
 * Prisma `Locale` enum'u (`TR`, `EN`) bulunur. Dönüşüm tek yerdedir.
 */
export const LOCALE_CODES = ["tr", "en"] as const;

export type LocaleCode = (typeof LOCALE_CODES)[number];

/** Tercih belirtilmediğinde Türkçe kullanılır (şartname 7.1). */
export const DEFAULT_LOCALE: LocaleCode = "tr";

export const LOCALE_LABELS: Record<LocaleCode, string> = {
  tr: "Türkçe",
  en: "English",
};

export function isLocaleCode(value: string): value is LocaleCode {
  return (LOCALE_CODES as readonly string[]).includes(value);
}

export function toPrismaLocale(code: LocaleCode): Locale {
  return code === "tr" ? "TR" : "EN";
}

export function otherLocale(code: LocaleCode): LocaleCode {
  return code === "tr" ? "en" : "tr";
}
