import type { Metadata } from "next";
import "@/styles/globals.css";

import { env } from "@/lib/env";
import { siteVerificationCodesSchema } from "@/server/settings/schemas";
import { verificationMetadata } from "@/server/seo/metadata";
import { getSiteSettings } from "@/server/settings/service";

/**
 * Kök yerleşim.
 *
 * Başlık, açıklama ve arama motoru doğrulama kodları site ayarlarından okunur;
 * kaynak koda işletmeye özgü bilgi yazılmaz (şartname 48.3). Dil segmenti
 * (`/tr`, `/en`) altındaki sayfalar `SiteShell` içinde kendi `lang` değerini
 * belirler; buradaki değer varsayılan dildir (şartname 7.1, 25).
 */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const parsed = siteVerificationCodesSchema.safeParse(settings.siteVerificationCodes);
  const codes = parsed.success ? parsed.data : { google: null, bing: null, yandex: null };

  const faviconUrl = settings.faviconMediaId ? `/api/media/${settings.faviconMediaId}` : null;

  return {
    metadataBase: new URL(env.APP_URL),
    title: settings.companyName || "Ürün Kataloğu",
    verification: verificationMetadata(codes),
    ...(faviconUrl ? { icons: { icon: faviconUrl } } : {}),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  const defaultLocale = settings.defaultLocale === "EN" ? "en" : "tr";

  return (
    <html lang={defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
