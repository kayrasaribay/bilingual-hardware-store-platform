import { env } from "@/lib/env";
import { singleLine } from "@/lib/html";

/**
 * E-posta adaptörü (şartname 31.2).
 *
 * İş mantığı sağlayıcıya bağlı değildir; SMTP veya API tabanlı bir servis
 * sonradan yalnızca bu dosyaya yeni bir adaptör eklenerek bağlanabilir.
 */
export type EmailMessage = {
  to: string[];
  subject: string;
  text: string;
  html: string;
};

export type EmailAdapter = {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
};

/**
 * Bellek adaptörü: gönderilen iletiyi saklar, dışarıya bir şey göndermez.
 * Testler ve sağlayıcı yapılandırılmadan yapılan geliştirme için kullanılır.
 * Üretimde kullanılmamalıdır.
 */
const sentMessages: EmailMessage[] = [];

export function createMemoryAdapter(): EmailAdapter {
  return {
    name: "memory",
    async send(message) {
      sentMessages.push(message);
    },
  };
}

/** Bellek adaptörünün gönderdiği iletiler (yalnızca test ve geliştirme). */
export function memoryOutbox(): readonly EmailMessage[] {
  return sentMessages;
}

export function clearMemoryOutbox(): void {
  sentMessages.length = 0;
}

/**
 * Başlık enjeksiyonuna karşı konu satırı tek satıra indirgenir ve alıcı
 * adresleri biçim denetiminden geçirilir (şartname 27.6).
 */
export function normalizeMessage(message: EmailMessage): EmailMessage {
  return {
    ...message,
    to: message.to.map(singleLine).filter((address) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)),
    subject: singleLine(message.subject),
  };
}

let adapter: EmailAdapter | null = null;

/**
 * Yapılandırılmış adaptörü döndürür; sağlayıcı kapalıysa `null`.
 *
 * SMTP sağlayıcısı bu sürümde uygulanmamıştır. Sessizce başka bir adaptöre
 * düşmek "gönderildi" izlenimi yaratacağı için açık hata verilir; hata talep
 * kaydını etkilemez, yalnızca bildirim durumuna yazılır (şartname 31.3).
 */
export function getEmailAdapter(): EmailAdapter | null {
  // Testlerin yerleştirdiği adaptör her zaman önceliklidir.
  if (adapter) {
    return adapter;
  }

  if (env.EMAIL_PROVIDER === "none") {
    return null;
  }

  if (env.EMAIL_PROVIDER === "memory") {
    adapter = createMemoryAdapter();
    return adapter;
  }

  throw new Error(
    `EMAIL_PROVIDER="${env.EMAIL_PROVIDER}" için adaptör bulunmuyor. ` +
      'Şu anda yalnızca "none" ve "memory" desteklenmektedir.',
  );
}

/** Testlerin adaptörü değiştirebilmesi için. */
export function setEmailAdapterForTesting(next: EmailAdapter | null): void {
  adapter = next;
}
