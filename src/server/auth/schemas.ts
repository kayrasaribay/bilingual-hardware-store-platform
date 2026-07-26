import { z } from "zod";

/**
 * Kimlik doğrulama ile ilgili ortak doğrulama şemaları (şartname 30.3).
 * Aynı şemalar hem sunucu eylemlerinde hem de kurulum komutunda kullanılır.
 */

export const passwordSchema = z
  .string()
  .min(12, "Parola en az 12 karakter olmalıdır.")
  .max(128, "Parola en fazla 128 karakter olabilir.")
  .refine((value) => /[a-zçğıöşü]/.test(value), "Parola en az bir küçük harf içermelidir.")
  .refine((value) => /[A-ZÇĞIİÖŞÜ]/.test(value), "Parola en az bir büyük harf içermelidir.")
  .refine((value) => /[0-9]/.test(value), "Parola en az bir rakam içermelidir.");

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
  .max(50, "Kullanıcı adı en fazla 50 karakter olabilir.")
  .regex(
    /^[a-z0-9._-]+$/,
    "Kullanıcı adı yalnızca küçük harf, rakam, nokta, alt çizgi ve tire içerebilir.",
  );

export const adminUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ad soyad en az 2 karakter olmalıdır.")
    .max(120, "Ad soyad en fazla 120 karakter olabilir."),
  username: usernameSchema,
  email: z.email("Geçerli bir e-posta adresi girin.").trim().toLowerCase(),
  password: passwordSchema,
});

/** Giriş formu. Kullanıcı adı veya e-posta ile giriş yapılabilir. */
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Kullanıcı adı veya e-posta girin.")
    .max(120, "Girilen değer çok uzun."),
  password: z.string().min(1, "Parola girin.").max(128, "Parola en fazla 128 karakter olabilir."),
});

export type LoginInput = z.infer<typeof loginSchema>;
