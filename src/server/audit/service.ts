import { headers } from "next/headers";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { getCurrentAdmin } from "@/server/auth/session";

/**
 * İşlem kayıtları (şartname 27.7, 28.19, 32.1).
 *
 * Kayıt tutmak asıl işlemi bozmamalıdır: bu modüldeki fonksiyonlar hata
 * fırlatmaz. Parola, oturum jetonu, dosya içeriği ve benzeri hassas alanlar
 * kaydedilmeden önce temizlenir.
 */

/** Şartname 27.7'deki işlemler. */
export const AUDIT_ACTIONS = [
  "auth.login",
  "auth.login_failed",
  "auth.logout",
  "product.create",
  "product.update",
  "product.publish",
  "product.archive",
  "product.delete",
  "product.bulk",
  "category.create",
  "category.update",
  "category.delete",
  "category.reorder",
  "brand.create",
  "brand.update",
  "brand.delete",
  "brand.reorder",
  "inquiry.status_change",
  "inquiry.archive",
  "inquiry.restore",
  "settings.update",
  "import.validate",
  "import.apply",
  "import.cancel",
  "export.products",
  "export.inquiries",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  "auth.login": "Giriş yapıldı",
  "auth.login_failed": "Başarısız giriş denemesi",
  "auth.logout": "Çıkış yapıldı",
  "product.create": "Ürün oluşturuldu",
  "product.update": "Ürün düzenlendi",
  "product.publish": "Ürün yayına alındı",
  "product.archive": "Ürün arşivlendi",
  "product.delete": "Ürün silindi",
  "product.bulk": "Ürünlerde toplu işlem",
  "category.create": "Kategori oluşturuldu",
  "category.update": "Kategori düzenlendi",
  "category.delete": "Kategori silindi",
  "category.reorder": "Kategori sırası değişti",
  "brand.create": "Marka oluşturuldu",
  "brand.update": "Marka düzenlendi",
  "brand.delete": "Marka silindi",
  "brand.reorder": "Marka sırası değişti",
  "inquiry.status_change": "Talep durumu değişti",
  "inquiry.archive": "Talep arşivlendi",
  "inquiry.restore": "Talep arşivden çıkarıldı",
  "settings.update": "Site ayarı değişti",
  "import.validate": "İçe aktarma dosyası doğrulandı",
  "import.apply": "İçe aktarma uygulandı",
  "import.cancel": "İçe aktarma iptal edildi",
  "export.products": "Ürünler dışa aktarıldı",
  "export.inquiries": "Talepler dışa aktarıldı",
};

/**
 * Kayda yazılmayacak alan adları (şartname 32.1).
 * Eşleşme küçük harfe indirgenip parça araması yapılarak yapılır; böylece
 * `passwordHash`, `tokenHash`, `secretKey` gibi türevler de yakalanır.
 */
const SENSITIVE_KEYS = [
  "password",
  "passwordhash",
  "token",
  "tokenhash",
  "secret",
  "apikey",
  "authorization",
  "cookie",
  "sessionid",
  "creditcard",
  "rawdata",
  "filecontent",
  "buffer",
];

const REDACTED = "[gizlendi]";

/** Uzun metinler kayıtta kısaltılır; log deposu şişmemelidir. */
const MAX_VALUE_LENGTH = 500;

function isSensitive(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z]/g, "");

  return SENSITIVE_KEYS.some((sensitive) => normalized.includes(sensitive));
}

/**
 * Kaydedilecek veriyi temizler: hassas alanlar gizlenir, uzun metinler
 * kısaltılır, iç içe nesneler sınırlı derinlikte işlenir.
 */
export function redact(value: unknown, depth = 0): Prisma.InputJsonValue {
  if (value === null || value === undefined) {
    return null as unknown as Prisma.InputJsonValue;
  }

  if (typeof value === "string") {
    return value.length > MAX_VALUE_LENGTH ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (depth >= 3) {
    return REDACTED;
  }

  if (Array.isArray(value)) {
    // Uzun listelerin tamamı kaydedilmez.
    return value.slice(0, 20).map((item) => redact(item, depth + 1));
  }

  if (typeof value === "object") {
    const output: Record<string, Prisma.InputJsonValue> = {};

    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      output[key] = isSensitive(key) ? REDACTED : redact(item, depth + 1);
    }

    return output;
  }

  return REDACTED;
}

export type AuditEntry = {
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  entityLabel?: string | null;
  before?: unknown;
  after?: unknown;
  /** Oturum açmamış işlemlerde (başarısız giriş gibi) elle verilir. */
  adminUserId?: string | null;
};

/** İstek başlıklarından istemci bilgisi; hata durumunda sessizce boş döner. */
async function requestContext(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get("x-forwarded-for");
    const ipAddress =
      forwarded !== null && forwarded.trim() !== ""
        ? (forwarded.split(",")[0]?.trim() ?? null)
        : headerList.get("x-real-ip");

    return {
      ipAddress: ipAddress === null || ipAddress === "" ? null : ipAddress,
      userAgent: headerList.get("user-agent")?.slice(0, 300) ?? null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/**
 * İşlem kaydı yazar. Kayıt yazılamazsa asıl işlem etkilenmez; hata yalnızca
 * sunucu günlüğüne düşer.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    const adminUserId =
      entry.adminUserId !== undefined ? entry.adminUserId : ((await getCurrentAdmin())?.id ?? null);
    const context = await requestContext();

    await prisma.auditLog.create({
      data: {
        adminUserId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        entityLabel: entry.entityLabel?.slice(0, 200) ?? null,
        beforeData: entry.before === undefined ? undefined : redact(entry.before),
        afterData: entry.after === undefined ? undefined : redact(entry.after),
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      },
    });
  } catch (error) {
    console.error("İşlem kaydı yazılamadı", error);
  }
}
