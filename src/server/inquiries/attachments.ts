import { randomUUID } from "node:crypto";

import {
  ALLOWED_ATTACHMENT_TYPES,
  type AttachmentExtension,
  type FormSettings,
} from "@/server/settings/form-schemas";
import { getStorageAdapter } from "@/server/media/storage";

/**
 * Talep ekleri (şartname 16.3, 27.5).
 *
 * Ekler herkese açık medya kütüphanesinden ayrı bir alanda saklanır ve
 * yalnızca yetkili indirme uçlarından sunulur. Dosya adı kullanıcı girdisinden
 * bağımsız olarak yeniden üretilir; yüklenen ad yalnızca gösterim için
 * temizlenerek saklanır.
 */

/** Ek dosyaların depolama ön eki. Görsellerle aynı klasöre karışmaz. */
const ATTACHMENT_PREFIX = "inquiries";

export type AttachmentRejection =
  | { reason: "count"; limit: number }
  | { reason: "size"; filename: string; limitMb: number }
  | { reason: "type"; filename: string }
  | { reason: "empty"; filename: string }
  | { reason: "disabled" };

export type AttachmentCheck =
  { accepted: true; files: File[] } | { accepted: false; rejection: AttachmentRejection };

export type StoredAttachment = {
  storageProvider: string;
  privateStorageKey: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
};

function extensionOf(filename: string): string {
  const parts = filename.toLowerCase().split(".");

  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

/**
 * Yüklenen adı gösterime uygun hale getirir: klasör ayırıcıları, denetim
 * karakterleri ve yol geçişi denemeleri temizlenir. Bu ad depolama anahtarında
 * kullanılmaz; yalnızca panelde gösterilir ve indirmede sunulur.
 */
export function safeDisplayFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";

  const cleaned = base
    // Denetim karakterleri dosya adından çıkarılır.
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/\.{2,}/g, ".")
    .trim();

  return cleaned === "" ? "dosya" : cleaned.slice(0, 150);
}

/**
 * Dosyaları kaydetmeden önce doğrular (şartname 16.3).
 * Uzantı ve MIME türü birlikte kontrol edilir; çalıştırılabilir dosyalar
 * listede bulunmadığı için reddedilir.
 */
export function validateAttachments(files: File[], settings: FormSettings): AttachmentCheck {
  const selected = files.filter((file) => file.size > 0 || file.name !== "");

  if (selected.length === 0) {
    return { accepted: true, files: [] };
  }

  if (!settings.attachmentsEnabled) {
    return { accepted: false, rejection: { reason: "disabled" } };
  }

  if (selected.length > settings.maxFileCount) {
    return { accepted: false, rejection: { reason: "count", limit: settings.maxFileCount } };
  }

  const maxBytes = settings.maxUploadMb * 1024 * 1024;

  for (const file of selected) {
    const displayName = safeDisplayFilename(file.name);

    if (file.size === 0) {
      return { accepted: false, rejection: { reason: "empty", filename: displayName } };
    }

    if (file.size > maxBytes) {
      return {
        accepted: false,
        rejection: { reason: "size", filename: displayName, limitMb: settings.maxUploadMb },
      };
    }

    const extension = extensionOf(file.name);
    const isAllowedExtension = (settings.allowedFileTypes as string[]).includes(extension);

    if (!isAllowedExtension) {
      return { accepted: false, rejection: { reason: "type", filename: displayName } };
    }

    const acceptedTypes: readonly string[] =
      ALLOWED_ATTACHMENT_TYPES[extension as AttachmentExtension];

    if (!acceptedTypes.includes(file.type)) {
      return { accepted: false, rejection: { reason: "type", filename: displayName } };
    }
  }

  return { accepted: true, files: selected };
}

/**
 * Doğrulanmış dosyaları depolamaya yazar.
 *
 * Yazma sırasında hata olursa o ana kadar yazılanlar silinir; yarım kalmış
 * gönderim arkasında dosya bırakmaz.
 */
export async function storeAttachments(files: File[]): Promise<StoredAttachment[]> {
  const storage = getStorageAdapter();
  const stored: StoredAttachment[] = [];

  try {
    for (const file of files) {
      const extension = extensionOf(file.name);
      const key = `${ATTACHMENT_PREFIX}/${new Date().getFullYear()}/${randomUUID()}.${extension}`;
      const data = Buffer.from(await file.arrayBuffer());

      await storage.save(key, data, file.type);

      stored.push({
        storageProvider: storage.name,
        privateStorageKey: key,
        originalFilename: safeDisplayFilename(file.name),
        mimeType: file.type,
        sizeBytes: data.byteLength,
      });
    }
  } catch (error) {
    await removeStoredAttachments(stored.map((item) => item.privateStorageKey));
    throw error;
  }

  return stored;
}

/** Yetim dosya bırakmamak için kullanılır (kayıt oluşturulamadığında). */
export async function removeStoredAttachments(keys: string[]): Promise<void> {
  const storage = getStorageAdapter();

  for (const key of keys) {
    await storage.remove(key).catch(() => undefined);
  }
}
