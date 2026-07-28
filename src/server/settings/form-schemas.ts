import { z } from "zod";

import { text, urlSchema } from "@/lib/validation/fields";

/**
 * Form ve bildirim ayarları (şartname 18.8 "Form ve bildirim", 16.3, 16.5).
 *
 * Ayarlar `SiteSettings.formSettings` JSON alanında saklanır; yeni sütun
 * gerektirmez. Bildirim alıcıları ayrı bir sütunda (`notificationEmails`)
 * tutulduğu için burada tekrarlanmaz.
 */

/**
 * Şartname 16.3'te önerilen dosya biçimleri. Anahtar uzantı, değer o uzantı
 * için kabul edilebilir MIME türleridir. Tarayıcılar aynı dosya için farklı
 * MIME türü bildirebildiğinden her uzantı birden fazla tür kabul eder.
 *
 * Boş MIME türü kabul edilmez: uzantı ile tür birlikte doğrulanmalıdır
 * (şartname 16.3).
 */
export const ALLOWED_ATTACHMENT_TYPES = {
  pdf: ["application/pdf"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  xls: ["application/vnd.ms-excel", "application/excel"],
  csv: ["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
} as const satisfies Record<string, readonly string[]>;

export type AttachmentExtension = keyof typeof ALLOWED_ATTACHMENT_TYPES;

export const ATTACHMENT_EXTENSIONS = Object.keys(ALLOWED_ATTACHMENT_TYPES) as [
  AttachmentExtension,
  ...AttachmentExtension[],
];

/** Şartname 16.3: varsayılan üst sınır 10 MB. */
const DEFAULT_MAX_UPLOAD_MB = 10;

/**
 * Aynı gönderimde kabul edilen dosya sayısı. Şartname bir sayı vermez;
 * sınırsız yükleme kaynak tüketimine açık olacağı için yapılandırılabilir bir
 * varsayılan kullanılır (şartname 27.5 boyut sınırı ilkesi).
 */
const DEFAULT_MAX_FILE_COUNT = 5;

export const formSettingsSchema = z.object({
  /** Dosya boyutu sınırı (şartname 18.8). */
  maxUploadMb: z.coerce
    .number()
    .int("Dosya boyutu sınırı tam sayı olmalıdır.")
    .min(1, "Dosya boyutu sınırı en az 1 MB olmalıdır.")
    .max(50, "Dosya boyutu sınırı en fazla 50 MB olabilir.")
    .default(DEFAULT_MAX_UPLOAD_MB),
  /** Gönderim başına dosya sayısı. */
  maxFileCount: z.coerce
    .number()
    .int("Dosya sayısı tam sayı olmalıdır.")
    .min(1, "En az 1 dosyaya izin verilmelidir.")
    .max(10, "En fazla 10 dosyaya izin verilebilir.")
    .default(DEFAULT_MAX_FILE_COUNT),
  /** İzin verilen dosya türleri (şartname 18.8). */
  allowedFileTypes: z
    .array(z.enum(ATTACHMENT_EXTENSIONS))
    .min(1, "En az bir dosya türü seçilmelidir.")
    .default([...ATTACHMENT_EXTENSIONS]),
  /** Dosya yükleme tamamen kapatılabilir. */
  attachmentsEnabled: z.coerce.boolean().default(true),
  /** Spam koruması: en kısa doldurma süresi (şartname 16.5). */
  minimumSubmitSeconds: z.coerce
    .number()
    .int("Süre tam sayı olmalıdır.")
    .min(0, "Süre negatif olamaz.")
    .max(120, "Süre en fazla 120 saniye olabilir.")
    .default(3),
  /** Spam koruması: bir IP adresinin saatlik gönderim hakkı (şartname 16.5). */
  maxSubmissionsPerHour: z.coerce
    .number()
    .int("Gönderim sayısı tam sayı olmalıdır.")
    .min(1, "Saatlik gönderim hakkı en az 1 olmalıdır.")
    .max(100, "Saatlik gönderim hakkı en fazla 100 olabilir.")
    .default(5),
  /** Spam koruması: aynı içeriğin tekrar kabul edilmeyeceği süre. */
  duplicateWindowMinutes: z.coerce
    .number()
    .int("Süre tam sayı olmalıdır.")
    .min(0, "Süre negatif olamaz.")
    .max(1440, "Süre en fazla 1440 dakika olabilir.")
    .default(10),
  /**
   * Gizlilik bilgilendirmesi bağlantısı (şartname 33.3).
   *
   * Ayarlar JSON olarak saklanıp tekrar okunduğu için şema kendi çıktısını da
   * kabul etmelidir: form boş dize, kayıtlı değer `null` gönderir.
   */
  privacyUrl: z
    .union([urlSchema, z.literal("")])
    .nullish()
    .transform((value) => (value === "" || value === null || value === undefined ? null : value)),
  /** Onay kutusu metni; boşsa arayüz sözlüğündeki varsayılan kullanılır. */
  consentTextTr: text(300).default(""),
  consentTextEn: text(300).default(""),
});

export type FormSettings = z.infer<typeof formSettingsSchema>;

/**
 * Kayıtlı JSON değerini okur. Eksik veya bozuk değerlerde varsayılanlara
 * düşer; ayar hatası formların çalışmasını engellememelidir.
 */
export function parseFormSettings(value: unknown): FormSettings {
  const parsed = formSettingsSchema.safeParse(value ?? {});

  return parsed.success ? parsed.data : formSettingsSchema.parse({});
}

/** Ayarlanan uzantılar için kabul edilen MIME türleri. */
export function allowedMimeTypes(extensions: AttachmentExtension[]): Set<string> {
  return new Set(extensions.flatMap((extension) => ALLOWED_ATTACHMENT_TYPES[extension]));
}

/** `<input accept="...">` değeri. */
export function acceptAttribute(extensions: AttachmentExtension[]): string {
  return extensions.map((extension) => `.${extension}`).join(",");
}
