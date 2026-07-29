import { NextResponse } from "next/server";

import { requireAdminForApi } from "@/server/auth/api-guard";

import { getAttachmentForDownload } from "@/server/inquiries/service";

/**
 * Talep eki indirme (şartname 16.3, 27.5).
 *
 * Dosyalar tahmin edilebilir herkese açık adreslerle sunulmaz: depolama
 * anahtarı dışarıya verilmez ve yetkilendirme servis katmanında doğrulanır
 * (şartname 27.3). Oturumu olmayan istek giriş sayfasına yönlendirilir.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminForApi();

  if ("response" in guard) {
    return guard.response;
  }

  const { id } = await context.params;

  const attachment = await getAttachmentForDownload(id);

  if (!attachment) {
    return NextResponse.json({ code: "NOT_FOUND", message: "Dosya bulunamadı." }, { status: 404 });
  }

  // Dosya adı başlıkta tırnak ve satır sonu taşımamalıdır.
  const safeName = attachment.filename.replace(/["\r\n]/g, "");

  return new NextResponse(new Uint8Array(attachment.data), {
    headers: {
      // Tarayıcıda çalıştırılmaması için indirme olarak sunulur.
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
