import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/env";

import type { EmailAdapter, EmailMessage } from "./adapter";

/**
 * SMTP adaptörü (şartname 31.2, 27.6).
 *
 * Bağlantı ayarları yalnızca ortam değişkenlerinden gelir; kaynak koda hiçbir
 * sunucu, kullanıcı adı veya parola yazılmaz (şartname 27.1). Gönderim
 * başarısız olursa hata yukarı iletilir ve talep kaydının bildirim durumuna
 * yazılır; sahte başarı üretilmez (şartname 31.3).
 *
 * Taşıyıcı ilk kullanımda kurulur ve tekrar kullanılır; her ileti için yeni
 * bağlantı açılmaz.
 */
let transporter: Transporter | null = null;

/**
 * TLS kararı: `SMTP_SECURE` verilmişse ona uyulur, verilmemişse 465 doğrudan
 * TLS, diğer portlar STARTTLS kabul edilir.
 */
function isDirectTls(): boolean {
  return env.SMTP_SECURE ?? env.SMTP_PORT === 465;
}

function getTransporter(): Transporter {
  if (transporter !== null) {
    return transporter;
  }

  const secure = isDirectTls();

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    // Kullanıcı adı verilmemişse kimlik doğrulaması olmayan sunucu kabul edilir
    // (yerel geçitler böyle çalışabilir).
    auth:
      env.SMTP_USER.trim() === "" ? undefined : { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    // STARTTLS kullanılan portlarda şifrelemeye geçiş zorunludur; sertifika
    // doğrulaması hiçbir durumda kapatılmaz (şartname 27.1).
    requireTLS: !secure,
    tls: { minVersion: "TLSv1.2" },
  });

  return transporter;
}

export function createSmtpAdapter(): EmailAdapter {
  return {
    name: "smtp",
    async send(message: EmailMessage) {
      await getTransporter().sendMail({
        from: env.EMAIL_FROM,
        to: message.to,
        subject: message.subject,
        // Düz metin ve HTML birlikte gönderilir; HTML gövdesindeki kullanıcı
        // girdisi `buildInquiryNotification` içinde kaçırılmıştır (şartname 27.4).
        text: message.text,
        html: message.html,
      });
    },
  };
}

/** Testlerin taşıyıcıyı sıfırlayabilmesi için. */
export function resetSmtpTransporter(): void {
  transporter = null;
}
