import { PublicErrorPage } from "@/components/public/error-page";
import { getRequestLocale } from "@/server/seo/request-locale";

export const metadata = { title: "404" };

/**
 * Dil segmentindeki sayfalar için 404 (şartname 32.2).
 *
 * `not-found.tsx` dinamik parametre alamadığı için dil, ara katmanın
 * eklediği `x-locale` başlığından okunur; böylece İngilizce adreste
 * İngilizce sayfa gösterilir (şartname 20.3).
 */
export default async function LocaleNotFound() {
  return <PublicErrorPage locale={await getRequestLocale()} variant="notFound" />;
}
