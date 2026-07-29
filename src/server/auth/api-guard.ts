import { NextResponse } from "next/server";

import type { AdminUser } from "@/generated/prisma/client";

import { getCurrentAdmin } from "./session";

/**
 * API uçları için yetkilendirme (şartname 27.3, 29.4, 32.2).
 *
 * Sayfalarda oturumsuz ziyaretçi giriş ekranına yönlendirilir; indirme ve veri
 * uçlarında ise yönlendirme yerine 403 döndürülür. Böylece bir dosya indirme
 * isteği sessizce HTML giriş sayfasına dönüşmez.
 *
 * Servis katmanı yetkilendirmeyi ayrıca doğrular; bu kontrol onun yerine
 * geçmez, yalnızca doğru HTTP yanıtını üretir.
 */
export type ApiGuardResult = { admin: AdminUser } | { response: NextResponse };

export async function requireAdminForApi(): Promise<ApiGuardResult> {
  const admin = await getCurrentAdmin();

  if (admin === null) {
    return {
      response: NextResponse.json(
        { code: "FORBIDDEN", message: "Bu işlem için yönetici girişi gerekir." },
        { status: 403 },
      ),
    };
  }

  return { admin };
}
