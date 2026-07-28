import { z } from "zod";

/**
 * Birden fazla şemanın paylaştığı alan tanımları (şartname 30.1).
 * Ayarlar ve katalog formları aynı kuralları kullanır.
 */

export const text = (max: number) =>
  z.string().trim().max(max, `En fazla ${max} karakter girilebilir.`);

/** Yalnızca güvenli protokollere izin verilir. */
export const urlSchema = z
  .url("Geçerli bir bağlantı girin.")
  .refine(
    (value) => value.startsWith("https://") || value.startsWith("http://"),
    "Bağlantı http:// veya https:// ile başlamalıdır.",
  );

/** Boş bırakılan bağlantı alanı null olarak saklanır. */
export const optionalUrl = z
  .union([urlSchema, z.literal("")])
  .transform((value) => (value === "" ? null : value));

/** Listelerdeki sıralama değeri. */
export const sortOrderSchema = z
  .number()
  .int("Sıralama değeri tam sayı olmalıdır.")
  .min(0, "Sıralama değeri negatif olamaz.")
  .max(9999, "Sıralama değeri en fazla 9999 olabilir.");

/**
 * Seçilmemiş medya alanı: form alanlarından boş dize, JSON listelerinden
 * `null` olarak gelebilir; ikisi de aynı sonuca çevrilir.
 */
export const optionalMediaId = z
  .union([z.uuid("Geçersiz görsel seçimi."), z.literal(""), z.null()])
  .transform((value) => (value === "" ? null : value));
