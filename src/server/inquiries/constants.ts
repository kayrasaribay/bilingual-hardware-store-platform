import type {
  ContactMethod,
  InquiryNotificationStatus,
  InquiryRequestType,
  InquiryStatus,
  InquiryType,
} from "@/generated/prisma/client";

/**
 * Talep sabitleri ve panel etiketleri (şartname 16.1, 17.1).
 *
 * Panelin arayüz dili Türkçedir (şartname 7.3); halka açık formların metinleri
 * `@/lib/i18n/dictionaries` içindedir.
 */

export const INQUIRY_STATUSES = [
  "NEW",
  "IN_PROGRESS",
  "COMPLETED",
  "IRRELEVANT",
] as const satisfies readonly InquiryStatus[];

/** Şartname 17.1'deki Türkçe karşılıklar. */
export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  NEW: "Yeni",
  IN_PROGRESS: "İşlemde",
  COMPLETED: "Tamamlandı",
  IRRELEVANT: "İlgisiz",
};

export const INQUIRY_TYPES = [
  "BULK_PURCHASE",
  "GENERAL_CONTACT",
  "BUSINESS_OPPORTUNITY",
  "TECHNICAL_SUPPORT",
] as const satisfies readonly InquiryType[];

export const INQUIRY_TYPE_LABELS: Record<InquiryType, string> = {
  BULK_PURCHASE: "Toplu alım",
  GENERAL_CONTACT: "Genel iletişim",
  BUSINESS_OPPORTUNITY: "İş fırsatı",
  TECHNICAL_SUPPORT: "Teknik destek",
};

export const INQUIRY_REQUEST_TYPES = [
  "PRICE_AND_STOCK",
  "BULK_OFFER",
  "PRODUCT_AVAILABILITY",
  "MATERIAL_LIST_REVIEW",
  "OTHER",
] as const satisfies readonly InquiryRequestType[];

/** Şartname 16.1 "Talep türleri". */
export const INQUIRY_REQUEST_TYPE_LABELS: Record<InquiryRequestType, string> = {
  PRICE_AND_STOCK: "Fiyat ve stok bilgisi",
  BULK_OFFER: "Toplu alım teklifi",
  PRODUCT_AVAILABILITY: "Ürün bulunabilirliği",
  MATERIAL_LIST_REVIEW: "Malzeme listesi değerlendirme",
  OTHER: "Diğer",
};

/**
 * E-posta konu satırındaki tür adı (şartname 31.1).
 * Örnek konu "[Yapı Market] Yeni Toplu Alım Talebi - TLP-…" biçiminde
 * olduğu için başlık düzeninde yazılır.
 */
export const INQUIRY_TYPE_SUBJECT_LABELS: Record<InquiryType, string> = {
  BULK_PURCHASE: "Toplu Alım",
  GENERAL_CONTACT: "Genel İletişim",
  BUSINESS_OPPORTUNITY: "İş Fırsatı",
  TECHNICAL_SUPPORT: "Teknik Destek",
};

export const CONTACT_METHODS = [
  "PHONE",
  "WHATSAPP",
  "EMAIL",
] as const satisfies readonly ContactMethod[];

/** Şartname 16.1 "Tercih edilen dönüş yöntemi". */
export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  PHONE: "Telefon",
  WHATSAPP: "WhatsApp",
  EMAIL: "E-posta",
};

export const NOTIFICATION_STATUS_LABELS: Record<InquiryNotificationStatus, string> = {
  PENDING: "Bildirim bekliyor",
  SENT: "Bildirim gönderildi",
  FAILED: "Bildirim gönderilemedi",
  SKIPPED: "Bildirim yapılandırılmamış",
};

/** Liste ekranındaki sayfa boyutu. */
export const INQUIRIES_PER_PAGE = 20;

export const INQUIRY_SORTS = ["yeni", "eski", "guncel", "durum"] as const;

export type InquirySort = (typeof INQUIRY_SORTS)[number];

export const INQUIRY_SORT_LABELS: Record<InquirySort, string> = {
  yeni: "En yeni gelenler",
  eski: "En eski gelenler",
  guncel: "Son güncellenen",
  durum: "Duruma göre",
};

/**
 * Geçerli durum geçişi.
 *
 * Şartname 17.1 durumları sayar ama aralarında kısıtlı bir geçiş şeması
 * tanımlamaz; bu yüzden her durumdan diğerine geçilebilir. Aynı duruma geçiş
 * anlamsızdır ve geçmişte gürültü oluşturacağı için reddedilir.
 */
export function isValidStatusTransition(from: InquiryStatus, to: InquiryStatus): boolean {
  return from !== to;
}

export function isInquiryStatus(value: string): value is InquiryStatus {
  return (INQUIRY_STATUSES as readonly string[]).includes(value);
}

export function isInquiryType(value: string): value is InquiryType {
  return (INQUIRY_TYPES as readonly string[]).includes(value);
}
