import { redirect } from "next/navigation";

import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { homePath } from "@/lib/routes";

/**
 * Kök adres varsayılan dile yönlendirilir (şartname 7.1).
 * Tarayıcı diline göre seçim Aşama 11'deki dil tercihi çalışmasına bırakıldı.
 */
export default function RootPage() {
  redirect(homePath(DEFAULT_LOCALE));
}
