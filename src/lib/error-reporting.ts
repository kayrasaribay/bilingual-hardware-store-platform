/**
 * Hata izleme entegrasyon noktası (şartname 32.4).
 *
 * Uygulama hiçbir sağlayıcıya bağlı değildir. Varsayılan davranış hatayı
 * sunucu/tarayıcı günlüğüne yazmaktır; `ERROR_MONITORING_DSN` tanımlandığında
 * bir sağlayıcı bağlanmak istenirse yalnızca bu dosyaya bir raporlayıcı
 * eklenir (`setErrorReporter`).
 *
 * Bu modül hem sunucuda hem tarayıcıda çalıştığı için ortam değişkenlerine
 * doğrudan erişmez; yapılandırma `registerErrorReporter` ile verilir.
 */

export type ErrorContext = {
  /** Hatanın oluştuğu bölüm: halka açık site, panel, sunucu eylemi… */
  scope: string;
  /** Next.js'in ürettiği istek kimliği; kullanıcıya da gösterilir. */
  digest?: string;
  /** Ek bilgi. Hassas veri (parola, jeton, dosya içeriği) eklenmemelidir. */
  extra?: Record<string, string | number | boolean | null>;
};

export type ErrorReporter = (error: unknown, context: ErrorContext) => void;

/** Sağlayıcı bağlanmadığında kullanılan varsayılan raporlayıcı. */
const consoleReporter: ErrorReporter = (error, context) => {
  console.error(`[${context.scope}]`, context.digest ?? "", error, context.extra ?? {});
};

let reporter: ErrorReporter = consoleReporter;

/**
 * Sağlayıcı raporlayıcısını bağlar. Uygulama başlangıcında bir kez çağrılır;
 * çağrılmazsa günlüğe yazma davranışı sürer.
 */
export function setErrorReporter(next: ErrorReporter | null): void {
  reporter = next ?? consoleReporter;
}

/** Hata bildirir. Raporlayıcı hata verirse asıl akış etkilenmez. */
export function reportError(error: unknown, context: ErrorContext): void {
  try {
    reporter(error, context);
  } catch (reportingError) {
    console.error("Hata izleme raporu gönderilemedi", reportingError);
  }
}
