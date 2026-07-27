import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/client";
import { getStorageAdapter } from "@/server/media/storage";

/**
 * Görselleri kimliğe göre sunar.
 *
 * Depolama anahtarı dışarıya verilmez; böylece dosyalar tahmin edilebilir
 * adreslerle servis edilmez (şartname 16.3). Site logosu gibi görseller halka
 * açık olduğu için bu uç yetki gerektirmez.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  const asset = await prisma.mediaAsset.findFirst({
    where: { id, deletedAt: null },
  });

  if (!asset) {
    return NextResponse.json({ code: "NOT_FOUND", message: "Görsel bulunamadı." }, { status: 404 });
  }

  try {
    const data = await getStorageAdapter().read(asset.storageKey);

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": asset.mimeType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { code: "STORAGE_ERROR", message: "Görsel okunamadı." },
      { status: 500 },
    );
  }
}
