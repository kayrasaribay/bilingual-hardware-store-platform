import { redirect } from "next/navigation";

import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { homePath } from "@/lib/routes";

/**
 * Kök adres varsayılan dile yönlendirilir (şartname 7.1).
 *
 * Ziyaretçinin dil tercihine (çerez) ve tarayıcı diline göre seçim ara
 * katmanda yapılır; buraya yalnızca ara katmanın çalışmadığı durumlarda
 * düşülür ve varsayılan dil kullanılır.
 */
export default function RootPage() {
  redirect(homePath(DEFAULT_LOCALE));
}
