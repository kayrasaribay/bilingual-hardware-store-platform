import { getEmailAdapter, normalizeMessage, type EmailMessage } from "./adapter";

/**
 * E-posta gönderimi (şartname 31.3).
 *
 * Bu fonksiyon hiçbir zaman hata fırlatmaz: talep kaydı e-posta gönderimine
 * bağlı olmamalıdır. Sonuç çağırana döndürülür ve talebin bildirim durumuna
 * yazılır.
 */
export type EmailResult =
  { status: "SENT" } | { status: "SKIPPED"; reason: string } | { status: "FAILED"; error: string };

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const normalized = normalizeMessage(message);

  if (normalized.to.length === 0) {
    return { status: "SKIPPED", reason: "Bildirim alıcısı tanımlı değil." };
  }

  let adapter;

  try {
    adapter = getEmailAdapter();
  } catch (error) {
    return { status: "FAILED", error: errorMessage(error) };
  }

  if (adapter === null) {
    return { status: "SKIPPED", reason: "E-posta sağlayıcısı kapalı (EMAIL_PROVIDER=none)." };
  }

  try {
    await adapter.send(normalized);
    return { status: "SENT" };
  } catch (error) {
    return { status: "FAILED", error: errorMessage(error) };
  }
}

function errorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);

  // Hata metni panelde gösterildiği için makul bir uzunlukta tutulur.
  return text.slice(0, 500);
}
