import { z } from "zod";

/**
 * Ortam değişkenleri uygulama başlarken tek noktadan doğrulanır.
 * Sonraki aşamalarda kullanılacak değişkenler (veritabanı, depolama, e-posta)
 * ilgili aşamada bu şemaya eklenir. Kullanılmayan değişken burada tutulmaz.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z
    .string()
    .min(1, "PostgreSQL bağlantı adresi gereklidir.")
    .startsWith("postgres", "Bağlantı adresi postgresql:// ile başlamalıdır."),
  /** Görsel depolama sağlayıcısı. Üretimde S3 uyumlu depolama eklenecektir. */
  STORAGE_PROVIDER: z.enum(["local", "s3"]).default("local"),
  /**
   * E-posta sağlayıcısı (şartname 31.2).
   * `none`: bildirim denenmez, talep kaydı yine de saklanır.
   * `memory`: ileti bellekte tutulur; test ve geliştirme içindir.
   * `smtp`: gerçek gönderim; bu sürümde adaptörü henüz yazılmamıştır.
   */
  EMAIL_PROVIDER: z.enum(["none", "memory", "smtp"]).default("none"),
});

function readEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(`Ortam değişkenleri geçersiz:\n${details}`);
  }

  return result.data;
}

export const env = readEnv();
