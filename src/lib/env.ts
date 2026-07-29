import { z } from "zod";

/**
 * Ortam değişkenleri uygulama başlarken tek noktadan doğrulanır (şartname 36).
 *
 * Sağlayıcıya özgü değişkenler yalnızca o sağlayıcı seçildiğinde zorunludur;
 * böylece geliştirme ortamı hiçbir dış servis kurulmadan çalışır. Eksik
 * yapılandırmada sessizce başka bir sağlayıcıya düşülmez (şartname 31.3).
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.url().default("http://localhost:3000"),
    DATABASE_URL: z
      .string()
      .min(1, "PostgreSQL bağlantı adresi gereklidir.")
      .startsWith("postgres", "Bağlantı adresi postgresql:// ile başlamalıdır."),

    // --- Depolama (şartname 23.1) ---
    /** `local`: geliştirme diski. `s3`: S3 uyumlu nesne depolama. */
    STORAGE_PROVIDER: z.enum(["local", "s3"]).default("local"),
    STORAGE_BUCKET: z.string().default(""),
    STORAGE_REGION: z.string().default("auto"),
    /** S3 uyumlu sağlayıcılar için uç adresi (R2, MinIO, Backblaze…). */
    STORAGE_ENDPOINT: z.string().default(""),
    STORAGE_ACCESS_KEY: z.string().default(""),
    STORAGE_SECRET_KEY: z.string().default(""),

    // --- E-posta (şartname 31.2) ---
    /**
     * `none`: bildirim denenmez, talep kaydı yine de saklanır.
     * `memory`: ileti bellekte tutulur; test ve geliştirme içindir.
     * `smtp`: gerçek gönderim.
     */
    EMAIL_PROVIDER: z.enum(["none", "memory", "smtp"]).default("none"),
    SMTP_HOST: z.string().default(""),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().default(""),
    SMTP_PASSWORD: z.string().default(""),
    /**
     * TLS davranışı. Boş bırakılırsa porta göre karar verilir: 465 doğrudan
     * TLS, diğer portlar STARTTLS.
     */
    SMTP_SECURE: z
      .enum(["true", "false", ""])
      .default("")
      .transform((value) => (value === "" ? null : value === "true")),
    EMAIL_FROM: z.string().default(""),

    // --- Hata izleme (şartname 32.4) ---
    ERROR_MONITORING_DSN: z.string().default(""),
  })
  .superRefine((value, ctx) => {
    if (value.STORAGE_PROVIDER === "s3") {
      const required = [
        ["STORAGE_BUCKET", value.STORAGE_BUCKET],
        ["STORAGE_ENDPOINT", value.STORAGE_ENDPOINT],
        ["STORAGE_ACCESS_KEY", value.STORAGE_ACCESS_KEY],
        ["STORAGE_SECRET_KEY", value.STORAGE_SECRET_KEY],
      ] as const;

      for (const [name, given] of required) {
        if (given.trim() === "") {
          ctx.addIssue({
            code: "custom",
            path: [name],
            message: `STORAGE_PROVIDER="s3" seçildiğinde ${name} zorunludur.`,
          });
        }
      }
    }

    if (value.EMAIL_PROVIDER === "smtp") {
      if (value.SMTP_HOST.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["SMTP_HOST"],
          message: 'EMAIL_PROVIDER="smtp" seçildiğinde SMTP_HOST zorunludur.',
        });
      }

      if (value.EMAIL_FROM.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["EMAIL_FROM"],
          message: 'EMAIL_PROVIDER="smtp" seçildiğinde EMAIL_FROM zorunludur.',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

function readEnv(): Env {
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
