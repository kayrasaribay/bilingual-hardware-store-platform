import { createHash, randomUUID } from "node:crypto";

import type { MediaAsset } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { requireAdmin } from "@/server/auth/session";

import { getStorageAdapter } from "./storage";

/**
 * Görsel yükleme servisi (şartname 23.2, 27.5).
 *
 * Yükleme yalnızca yetkili yöneticiye açıktır; dosya türü hem uzantı hem MIME
 * üzerinden doğrulanır ve dosya adı güvenli biçimde yeniden üretilir.
 */

/** Şartname 23.2'de izin verilen görsel biçimleri. */
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "ico"]);

/** Görseller için üst sınır. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type UploadResult =
  { success: true; mediaAsset: MediaAsset } | { success: false; message: string };

function extensionOf(filename: string): string {
  const parts = filename.toLowerCase().split(".");

  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

export async function uploadImage(file: File): Promise<UploadResult> {
  const admin = await requireAdmin();

  if (file.size === 0) {
    return { success: false, message: "Dosya seçilmedi." };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { success: false, message: "Dosya boyutu 5 MB sınırını aşıyor." };
  }

  const expectedExtension = ALLOWED_IMAGE_TYPES[file.type];
  const actualExtension = extensionOf(file.name);

  // Uzantı ve MIME türü birlikte kontrol edilir (şartname 16.3).
  if (!expectedExtension || !ALLOWED_EXTENSIONS.has(actualExtension)) {
    return {
      success: false,
      message: "Yalnızca JPG, PNG, WEBP veya ICO dosyaları yüklenebilir.",
    };
  }

  const data = Buffer.from(await file.arrayBuffer());
  const storage = getStorageAdapter();

  // Dosya adı kullanıcı girdisinden bağımsız olarak yeniden üretilir.
  const storageKey = `${new Date().getFullYear()}/${randomUUID()}.${expectedExtension}`;

  await storage.save(storageKey, data, file.type);

  const mediaAsset = await prisma.mediaAsset.create({
    data: {
      storageProvider: storage.name,
      storageKey,
      originalFilename: file.name.slice(0, 200),
      mimeType: file.type,
      sizeBytes: data.byteLength,
      checksum: createHash("sha256").update(data).digest("hex"),
      createdByAdminId: admin.id,
    },
  });

  return { success: true, mediaAsset };
}

/** Panelde seçilebilecek görselleri listeler. */
export async function listImages(limit = 50): Promise<MediaAsset[]> {
  await requireAdmin();

  return prisma.mediaAsset.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
