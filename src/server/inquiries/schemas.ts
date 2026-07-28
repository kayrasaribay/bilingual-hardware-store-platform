import { z } from "zod";

import type { LocaleCode } from "@/lib/i18n/locales";

import { CONTACT_METHODS, INQUIRY_REQUEST_TYPES } from "./constants";

/**
 * Form doğrulama şemaları (şartname 16.1, 16.2, 30.1, 30.4).
 *
 * Doğrulama hem tarayıcıda hem sunucuda aynı kurallarla çalışır; sunucu
 * doğrulaması tek başına yeterlidir (şartname 27.1). Hata mesajları
 * ziyaretçinin diline göre üretildiği için şemalar birer fonksiyondur.
 */

/** Alan uzunlukları (şartname 30.1, 30.4). */
export const FIELD_LIMITS = {
  fullName: { min: 2, max: 120 },
  phone: { min: 7, max: 30 },
  email: { max: 160 },
  companyName: { max: 150 },
  subject: { min: 3, max: 150 },
  productInterest: { min: 2, max: 200 },
  message: { min: 10, max: 2000 },
} as const;

type Messages = {
  fullNameRequired: string;
  fullNameTooShort: string;
  fullNameTooLong: string;
  phoneRequired: string;
  phoneInvalid: string;
  phoneTooLong: string;
  emailRequired: string;
  emailInvalid: string;
  emailTooLong: string;
  companyTooLong: string;
  subjectRequired: string;
  subjectTooShort: string;
  subjectTooLong: string;
  productInterestRequired: string;
  productInterestTooLong: string;
  requestTypeRequired: string;
  contactMethodRequired: string;
  quantityInvalid: string;
  quantityTooLarge: string;
  messageRequired: string;
  messageTooShort: string;
  messageTooLong: string;
  consentRequired: string;
};

const MESSAGES: Record<LocaleCode, Messages> = {
  tr: {
    fullNameRequired: "Ad soyad zorunludur.",
    fullNameTooShort: "Ad soyad en az 2 karakter olmalıdır.",
    fullNameTooLong: "Ad soyad en fazla 120 karakter olabilir.",
    phoneRequired: "Telefon numarası zorunludur.",
    phoneInvalid: "Geçerli bir telefon numarası girin.",
    phoneTooLong: "Telefon numarası en fazla 30 karakter olabilir.",
    emailRequired: "E-posta adresi zorunludur.",
    emailInvalid: "Geçerli bir e-posta adresi girin.",
    emailTooLong: "E-posta adresi en fazla 160 karakter olabilir.",
    companyTooLong: "Firma adı en fazla 150 karakter olabilir.",
    subjectRequired: "Konu zorunludur.",
    subjectTooShort: "Konu en az 3 karakter olmalıdır.",
    subjectTooLong: "Konu en fazla 150 karakter olabilir.",
    productInterestRequired: "İlgilendiğiniz ürün veya ürün grubu zorunludur.",
    productInterestTooLong: "Ürün bilgisi en fazla 200 karakter olabilir.",
    requestTypeRequired: "Talep türü seçilmelidir.",
    contactMethodRequired: "Tercih edilen dönüş yöntemi seçilmelidir.",
    quantityInvalid: "Miktar sıfırdan büyük bir sayı olmalıdır.",
    quantityTooLarge: "Miktar çok büyük.",
    messageRequired: "Mesaj zorunludur.",
    messageTooShort: "Mesaj en az 10 karakter olmalıdır.",
    messageTooLong: "Mesaj en fazla 2000 karakter olabilir.",
    consentRequired: "Devam etmek için gizlilik bilgilendirmesini onaylamalısınız.",
  },
  en: {
    fullNameRequired: "Full name is required.",
    fullNameTooShort: "Full name must be at least 2 characters.",
    fullNameTooLong: "Full name can be at most 120 characters.",
    phoneRequired: "Phone number is required.",
    phoneInvalid: "Enter a valid phone number.",
    phoneTooLong: "Phone number can be at most 30 characters.",
    emailRequired: "E-mail address is required.",
    emailInvalid: "Enter a valid e-mail address.",
    emailTooLong: "E-mail address can be at most 160 characters.",
    companyTooLong: "Company name can be at most 150 characters.",
    subjectRequired: "Subject is required.",
    subjectTooShort: "Subject must be at least 3 characters.",
    subjectTooLong: "Subject can be at most 150 characters.",
    productInterestRequired: "The product or product group you are interested in is required.",
    productInterestTooLong: "Product information can be at most 200 characters.",
    requestTypeRequired: "Select a request type.",
    contactMethodRequired: "Select a preferred contact method.",
    quantityInvalid: "Quantity must be a number greater than zero.",
    quantityTooLarge: "Quantity is too large.",
    messageRequired: "Message is required.",
    messageTooShort: "Message must be at least 10 characters.",
    messageTooLong: "Message can be at most 2000 characters.",
    consentRequired: "You must accept the privacy notice to continue.",
  },
};

export function inquiryMessages(locale: LocaleCode): Messages {
  return MESSAGES[locale];
}

/**
 * Telefon numarası. Kullanıcının yazdığı biçim korunur; yalnızca uçlardaki
 * boşluklar ve tekrar eden boşluklar sadeleştirilir (şartname 30.1).
 */
function phoneField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, messages.phoneRequired)
        .max(FIELD_LIMITS.phone.max, messages.phoneTooLong)
        .regex(/^[+()0-9\s-]+$/, messages.phoneInvalid)
        // En az yedi rakam: alan kodu olmadan bile ulaşılabilir bir numara.
        .refine(
          (value) => (value.match(/\d/g) ?? []).length >= FIELD_LIMITS.phone.min,
          messages.phoneInvalid,
        ),
    );
}

function emailField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim())
    .pipe(
      z
        .string()
        .min(1, messages.emailRequired)
        .max(FIELD_LIMITS.email.max, messages.emailTooLong)
        .pipe(z.email(messages.emailInvalid)),
    );
}

function fullNameField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim())
    .pipe(
      z
        .string()
        .min(1, messages.fullNameRequired)
        .min(FIELD_LIMITS.fullName.min, messages.fullNameTooShort)
        .max(FIELD_LIMITS.fullName.max, messages.fullNameTooLong),
    );
}

function companyField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().max(FIELD_LIMITS.companyName.max, messages.companyTooLong))
    .transform((value) => (value === "" ? null : value));
}

function messageField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim())
    .pipe(
      z
        .string()
        .min(1, messages.messageRequired)
        .min(FIELD_LIMITS.message.min, messages.messageTooShort)
        .max(FIELD_LIMITS.message.max, messages.messageTooLong),
    );
}

/** Onay kutusu kabul edilmelidir (şartname 30.4). */
function consentField(messages: Messages) {
  return z.literal(true, { message: messages.consentRequired });
}

/**
 * Miktar isteğe bağlıdır (şartname 16.1). Virgül ondalık ayırıcı olarak
 * kabul edilir; değer veritabanında ondalık sayı olarak saklanır.
 */
function quantityField(messages: Messages) {
  return z
    .string()
    .transform((value) => value.trim().replace(",", "."))
    .pipe(
      z.union([
        z.literal(""),
        z
          .string()
          .regex(/^\d+(\.\d{1,3})?$/, messages.quantityInvalid)
          .refine((value) => Number(value) > 0, messages.quantityInvalid)
          .refine((value) => Number(value) <= 999_999, messages.quantityTooLarge),
      ]),
    )
    .transform((value) => (value === "" ? null : value));
}

/** Toplu alım formu (şartname 16.1). */
export function bulkInquirySchema(locale: LocaleCode) {
  const messages = inquiryMessages(locale);

  return z.object({
    fullName: fullNameField(messages),
    phone: phoneField(messages),
    email: emailField(messages),
    companyName: companyField(messages),
    productInterest: z
      .string()
      .transform((value) => value.trim())
      .pipe(
        z
          .string()
          .min(FIELD_LIMITS.productInterest.min, messages.productInterestRequired)
          .max(FIELD_LIMITS.productInterest.max, messages.productInterestTooLong),
      ),
    requestType: z.enum(INQUIRY_REQUEST_TYPES, { message: messages.requestTypeRequired }),
    quantity: quantityField(messages),
    preferredContactMethod: z.enum(CONTACT_METHODS, { message: messages.contactMethodRequired }),
    message: messageField(messages),
    consent: consentField(messages),
  });
}

/** İş fırsatı veya genel iletişim formu (şartname 16.2). */
export function contactInquirySchema(locale: LocaleCode) {
  const messages = inquiryMessages(locale);

  return z.object({
    fullName: fullNameField(messages),
    phone: phoneField(messages),
    email: emailField(messages),
    companyName: companyField(messages),
    subject: z
      .string()
      .transform((value) => value.trim())
      .pipe(
        z
          .string()
          .min(1, messages.subjectRequired)
          .min(FIELD_LIMITS.subject.min, messages.subjectTooShort)
          .max(FIELD_LIMITS.subject.max, messages.subjectTooLong),
      ),
    preferredContactMethod: z.enum(CONTACT_METHODS, { message: messages.contactMethodRequired }),
    message: messageField(messages),
    consent: consentField(messages),
  });
}

export type BulkInquiryInput = z.infer<ReturnType<typeof bulkInquirySchema>>;
export type ContactInquiryInput = z.infer<ReturnType<typeof contactInquirySchema>>;

/** Panelden eklenen iç not (şartname 28.16). */
export const internalNoteSchema = z.object({
  body: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1, "Not boş olamaz.").max(2000, "Not en fazla 2000 karakter olabilir.")),
});

/** Panelden yapılan durum değişikliği (şartname 17.3). */
export const statusChangeSchema = z.object({
  toStatus: z.enum(["NEW", "IN_PROGRESS", "COMPLETED", "IRRELEVANT"], {
    message: "Geçerli bir durum seçin.",
  }),
  note: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().max(500, "Not en fazla 500 karakter olabilir."))
    .transform((value) => (value === "" ? null : value)),
});
