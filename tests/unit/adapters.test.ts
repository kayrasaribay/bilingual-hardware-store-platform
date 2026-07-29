import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Sağlayıcı adaptörleri ve ortam doğrulaması
 * (şartname 23.1, 27.5, 31.2, 31.3, 32.4, 36).
 *
 * Hiçbir test gerçek SMTP sunucusuna veya S3 hesabına bağlanmaz; ağ katmanı
 * taklit edilir.
 */

describe("ortam değişkeni doğrulaması", () => {
  const base = {
    DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
    APP_URL: "http://localhost:3000",
  };

  async function parseEnv(values: Record<string, string>) {
    vi.resetModules();
    const previous = { ...process.env };

    for (const key of Object.keys(process.env)) {
      if (key.startsWith("STORAGE_") || key.startsWith("SMTP_") || key.startsWith("EMAIL_")) {
        delete process.env[key];
      }
    }

    Object.assign(process.env, base, values);

    try {
      const loaded = await import("@/lib/env");
      return { ok: true as const, env: loaded.env };
    } catch (error) {
      return { ok: false as const, message: error instanceof Error ? error.message : "" };
    } finally {
      process.env = previous;
      vi.resetModules();
    }
  }

  it("varsayılan olarak yerel depolama ve kapalı e-posta kullanır", async () => {
    const result = await parseEnv({});

    expect(result.ok).toBe(true);
    expect(result.ok && result.env.STORAGE_PROVIDER).toBe("local");
    expect(result.ok && result.env.EMAIL_PROVIDER).toBe("none");
  });

  it("S3 seçildiğinde eksik yapılandırmayı reddeder", async () => {
    const result = await parseEnv({ STORAGE_PROVIDER: "s3" });

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.message).toContain("STORAGE_BUCKET");
    expect(result.ok === false && result.message).toContain("STORAGE_ACCESS_KEY");
  });

  it("S3 yapılandırması tamamsa kabul eder", async () => {
    const result = await parseEnv({
      STORAGE_PROVIDER: "s3",
      STORAGE_BUCKET: "kova",
      STORAGE_ENDPOINT: "https://ornek.test",
      STORAGE_ACCESS_KEY: "anahtar",
      STORAGE_SECRET_KEY: "gizli",
    });

    expect(result.ok).toBe(true);
    expect(result.ok && result.env.STORAGE_BUCKET).toBe("kova");
  });

  it("SMTP seçildiğinde sunucu ve gönderen adresi zorunludur", async () => {
    const result = await parseEnv({ EMAIL_PROVIDER: "smtp" });

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.message).toContain("SMTP_HOST");
    expect(result.ok === false && result.message).toContain("EMAIL_FROM");
  });

  it("SMTP yapılandırması tamamsa kabul eder", async () => {
    const result = await parseEnv({
      EMAIL_PROVIDER: "smtp",
      SMTP_HOST: "smtp.ornek.test",
      EMAIL_FROM: "bildirim@ornek.test",
    });

    expect(result.ok).toBe(true);
    // Varsayılan port STARTTLS içindir.
    expect(result.ok && result.env.SMTP_PORT).toBe(587);
    expect(result.ok && result.env.SMTP_SECURE).toBeNull();
  });

  it("geçersiz veritabanı adresini reddeder", async () => {
    const result = await parseEnv({});
    expect(result.ok).toBe(true);

    const bad = await (async () => {
      vi.resetModules();
      const previous = { ...process.env };
      process.env.DATABASE_URL = "mysql://localhost/db";

      try {
        await import("@/lib/env");
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, message: error instanceof Error ? error.message : "" };
      } finally {
        process.env = previous;
        vi.resetModules();
      }
    })();

    expect(bad.ok).toBe(false);
    expect(bad.ok === false && bad.message).toContain("DATABASE_URL");
  });
});

describe("S3 uyumlu depolama adaptörü", () => {
  const config = {
    STORAGE_PROVIDER: "s3",
    STORAGE_BUCKET: "urun-gorselleri",
    STORAGE_REGION: "auto",
    STORAGE_ENDPOINT: "https://ornek.r2.test",
    STORAGE_ACCESS_KEY: "AKIAORNEK",
    STORAGE_SECRET_KEY: "gizli-anahtar",
    DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  };

  let previousEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    previousEnv = { ...process.env };
    Object.assign(process.env, config);
    vi.resetModules();
  });

  afterEach(() => {
    process.env = previousEnv;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  async function loadAdapter() {
    const { createS3Adapter, resetS3Client } = await import("@/server/media/s3");
    resetS3Client();

    return createS3Adapter();
  }

  it("dosyayı PUT ile yazar", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 200 }));

    const adapter = await loadAdapter();
    await adapter.save("2026/abc.png", Buffer.from([1, 2, 3]), "image/png");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const request = fetchMock.mock.calls[0]?.[0] as Request;

    expect(request.method).toBe("PUT");
    expect(request.url).toBe("https://ornek.r2.test/urun-gorselleri/2026/abc.png");
    // İstek imzalanmış olmalıdır.
    expect(request.headers.get("authorization")).toContain("AWS4-HMAC-SHA256");
  });

  it("dosyayı GET ile okur", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([7, 8, 9]), { status: 200 }),
    );

    const adapter = await loadAdapter();
    const data = await adapter.read("2026/abc.png");

    expect(Buffer.from(data).equals(Buffer.from([7, 8, 9]))).toBe(true);
  });

  it("dosyayı DELETE ile siler", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));

    const adapter = await loadAdapter();
    await adapter.remove("2026/abc.png");

    expect((fetchMock.mock.calls[0]?.[0] as Request).method).toBe("DELETE");
  });

  it("olmayan dosyanın silinmesini hata saymaz", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 404 }));

    const adapter = await loadAdapter();

    await expect(adapter.remove("2026/yok.png")).resolves.toBeUndefined();
  });

  it("sağlayıcı hatasını yükseltir", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<Error>AccessDenied</Error>", { status: 403 }),
    );

    const adapter = await loadAdapter();

    await expect(adapter.save("2026/abc.png", Buffer.from([1]), "image/png")).rejects.toThrow(
      "yazma",
    );
  });

  it("yol geçişi denemesini reddeder", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 200 }));

    const adapter = await loadAdapter();

    for (const key of ["../gizli.png", "/etc/passwd", "https://baska.test/dosya.png"]) {
      await expect(adapter.read(key)).rejects.toThrow("Geçersiz dosya yolu.");
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("anahtardaki özel karakterleri adreste kaçırır", async () => {
    const { s3ObjectUrl } = await import("@/server/media/s3");

    expect(s3ObjectUrl("2026/ad soyad.png")).toBe(
      "https://ornek.r2.test/urun-gorselleri/2026/ad%20soyad.png",
    );
  });

  it("sağlayıcı seçimi S3 adaptörünü döndürür", async () => {
    const { getStorageAdapter, resetStorageAdapter } = await import("@/server/media/storage");
    resetStorageAdapter();

    expect(getStorageAdapter().name).toBe("s3");

    resetStorageAdapter();
  });
});

describe("yerel depolama adaptörü", () => {
  it("varsayılan yapılandırmada yerel disk kullanılır", async () => {
    const previous = { ...process.env };
    delete process.env.STORAGE_PROVIDER;
    vi.resetModules();

    try {
      const { getStorageAdapter, resetStorageAdapter } = await import("@/server/media/storage");
      resetStorageAdapter();

      expect(getStorageAdapter().name).toBe("local");

      resetStorageAdapter();
    } finally {
      process.env = previous;
      vi.resetModules();
    }
  });
});

describe("SMTP adaptörü", () => {
  const config = {
    EMAIL_PROVIDER: "smtp",
    SMTP_HOST: "smtp.ornek.test",
    SMTP_PORT: "465",
    SMTP_USER: "kullanici",
    SMTP_PASSWORD: "parola",
    EMAIL_FROM: "bildirim@ornek.test",
    DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  };

  let previousEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    previousEnv = { ...process.env };
    Object.assign(process.env, config);
    vi.resetModules();
  });

  afterEach(() => {
    process.env = previousEnv;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("iletiyi yapılandırılmış sunucuya gönderir", async () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: "1" });
    const createTransport = vi.fn().mockReturnValue({ sendMail });

    vi.doMock("nodemailer", () => ({ default: { createTransport } }));

    const { createSmtpAdapter, resetSmtpTransporter } = await import("@/server/email/smtp");
    resetSmtpTransporter();

    await createSmtpAdapter().send({
      to: ["alici@ornek.test"],
      subject: "Yeni talep",
      text: "metin",
      html: "<p>metin</p>",
    });

    const options = createTransport.mock.calls[0]?.[0];

    expect(options.host).toBe("smtp.ornek.test");
    expect(options.port).toBe(465);
    // 465 doğrudan TLS kullanır.
    expect(options.secure).toBe(true);
    expect(options.auth).toEqual({ user: "kullanici", pass: "parola" });
    expect(options.tls.minVersion).toBe("TLSv1.2");

    const mail = sendMail.mock.calls[0]?.[0];

    expect(mail.from).toBe("bildirim@ornek.test");
    expect(mail.to).toEqual(["alici@ornek.test"]);
    expect(mail.subject).toBe("Yeni talep");
    expect(mail.html).toBe("<p>metin</p>");
    expect(mail.text).toBe("metin");
  });

  it("STARTTLS portunda şifrelemeyi zorunlu kılar", async () => {
    process.env.SMTP_PORT = "587";

    const createTransport = vi.fn().mockReturnValue({ sendMail: vi.fn() });
    vi.doMock("nodemailer", () => ({ default: { createTransport } }));

    const { createSmtpAdapter, resetSmtpTransporter } = await import("@/server/email/smtp");
    resetSmtpTransporter();

    await createSmtpAdapter().send({ to: ["a@b.test"], subject: "k", text: "", html: "" });

    const options = createTransport.mock.calls[0]?.[0];

    expect(options.secure).toBe(false);
    expect(options.requireTLS).toBe(true);
  });

  it("kullanıcı adı yoksa kimlik doğrulaması göndermez", async () => {
    process.env.SMTP_USER = "";
    process.env.SMTP_PASSWORD = "";

    const createTransport = vi.fn().mockReturnValue({ sendMail: vi.fn() });
    vi.doMock("nodemailer", () => ({ default: { createTransport } }));

    const { createSmtpAdapter, resetSmtpTransporter } = await import("@/server/email/smtp");
    resetSmtpTransporter();

    await createSmtpAdapter().send({ to: ["a@b.test"], subject: "k", text: "", html: "" });

    expect(createTransport.mock.calls[0]?.[0].auth).toBeUndefined();
  });

  it("gönderim hatasında sonucu FAILED olarak döndürür ve hata fırlatmaz", async () => {
    vi.doMock("nodemailer", () => ({
      default: {
        createTransport: () => ({
          sendMail: () => Promise.reject(new Error("SMTP bağlantısı kurulamadı.")),
        }),
      },
    }));

    const { resetSmtpTransporter } = await import("@/server/email/smtp");
    resetSmtpTransporter();

    const { setEmailAdapterForTesting } = await import("@/server/email/adapter");
    setEmailAdapterForTesting(null);

    const { sendEmail } = await import("@/server/email/service");
    const result = await sendEmail({
      to: ["alici@ornek.test"],
      subject: "Yeni talep",
      text: "",
      html: "",
    });

    // Şartname 31.3: gönderim hatası akışı bozmaz, sonuç raporlanır.
    expect(result.status).toBe("FAILED");
    expect(result.status === "FAILED" && result.error).toContain("SMTP bağlantısı kurulamadı.");

    setEmailAdapterForTesting(null);
  });

  it("sağlayıcı seçimi SMTP adaptörünü döndürür", async () => {
    vi.doMock("nodemailer", () => ({
      default: { createTransport: () => ({ sendMail: vi.fn() }) },
    }));

    const { getEmailAdapter, setEmailAdapterForTesting } = await import("@/server/email/adapter");
    setEmailAdapterForTesting(null);

    expect(getEmailAdapter()?.name).toBe("smtp");

    setEmailAdapterForTesting(null);
  });
});

describe("hata izleme adaptörü", () => {
  afterEach(async () => {
    const { setErrorReporter } = await import("@/lib/error-reporting");
    setErrorReporter(null);
    vi.restoreAllMocks();
  });

  it("varsayılan olarak günlüğe yazar", async () => {
    const { reportError } = await import("@/lib/error-reporting");
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    reportError(new Error("bozuldu"), { scope: "public" });

    expect(spy).toHaveBeenCalled();
  });

  it("bağlanan sağlayıcıya iletir", async () => {
    const { reportError, setErrorReporter } = await import("@/lib/error-reporting");
    const reporter = vi.fn();

    setErrorReporter(reporter);
    reportError(new Error("bozuldu"), { scope: "admin", digest: "abc" });

    expect(reporter).toHaveBeenCalledTimes(1);
    expect(reporter.mock.calls[0]?.[1]).toEqual({ scope: "admin", digest: "abc" });
  });

  it("sağlayıcı hata verirse akışı bozmaz", async () => {
    const { reportError, setErrorReporter } = await import("@/lib/error-reporting");
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    setErrorReporter(() => {
      throw new Error("izleme servisi kapalı");
    });

    expect(() => reportError(new Error("bozuldu"), { scope: "public" })).not.toThrow();
  });
});
