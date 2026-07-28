import { createHash } from "node:crypto";

import { prisma } from "@/lib/db/client";
import type { FormSettings } from "@/server/settings/form-schemas";

/**
 * Form spam koruması (şartname 16.5, 27.6).
 *
 * Uygulanan katmanlar:
 * - gizli honeypot alanı,
 * - minimum form doldurma süresi,
 * - IP adresi başına sunucu tarafı oran sınırlama,
 * - aynı içeriğin kısa süre içinde tekrar gönderilmesinin engellenmesi.
 *
 * CAPTCHA şartnamede isteğe bağlıdır ve zorunlu sağlayıcı bağımlılığı
 * oluşturmamalıdır (şartname 16.5); `CAPTCHA_PROVIDER` varsayılan olarak
 * "none" olduğu için bu sürümde doğrulama yapılmaz.
 */

export type SpamRejection = "honeypot" | "too-fast" | "rate-limit" | "duplicate";

export type SpamCheckResult = { accepted: true } | { accepted: false; reason: SpamRejection };

const ACCEPTED: SpamCheckResult = { accepted: true };

/**
 * Gönderim içeriğinin özeti. Ham veri saklanmaz; yalnızca tekrar gönderim
 * karşılaştırması için özet tutulur (şartname 27.6).
 */
export function buildContentHash(parts: (string | null)[]): string {
  return createHash("sha256")
    .update(parts.map((part) => (part ?? "").trim().toLowerCase()).join("|"))
    .digest("hex");
}

/**
 * Formun sunucuda üretildiği an. Gizli alanda taşınır ve en kısa doldurma
 * süresi kontrolünde kullanılır (şartname 16.5).
 */
export function issueFormTimestamp(): number {
  return Date.now();
}

/**
 * Tarayıcıdan bağımsız kontroller. Saf fonksiyon olduğu için ayrıca test edilir.
 *
 * `startedAt` formun sunucuda üretildiği zamandır. Değer istemciden geldiği
 * için tek başına güvenilmez; oran sınırlama ve honeypot ile birlikte anlam
 * kazanır. Okunamayan veya gelecekteki bir değer, alanı atlayan bir bot
 * göstergesi sayılır.
 */
export function checkSubmissionTiming(
  honeypot: string,
  startedAt: string,
  settings: FormSettings,
  now: number = Date.now(),
): SpamCheckResult {
  if (honeypot.trim() !== "") {
    return { accepted: false, reason: "honeypot" };
  }

  if (settings.minimumSubmitSeconds === 0) {
    return ACCEPTED;
  }

  const started = Number.parseInt(startedAt, 10);

  if (!Number.isFinite(started) || started <= 0 || started > now) {
    return { accepted: false, reason: "too-fast" };
  }

  const elapsedSeconds = (now - started) / 1000;

  return elapsedSeconds < settings.minimumSubmitSeconds
    ? { accepted: false, reason: "too-fast" }
    : ACCEPTED;
}

/** Oran sınırlama ve tekrar gönderim kontrolü; her ikisi de veritabanında yapılır. */
export async function checkSubmissionHistory(
  ipAddress: string | null,
  contentHash: string,
  settings: FormSettings,
): Promise<SpamCheckResult> {
  if (settings.duplicateWindowMinutes > 0) {
    const duplicateSince = new Date(Date.now() - settings.duplicateWindowMinutes * 60 * 1000);

    const duplicates = await prisma.inquirySubmissionAttempt.count({
      where: { contentHash, createdAt: { gte: duplicateSince } },
    });

    if (duplicates > 0) {
      return { accepted: false, reason: "duplicate" };
    }
  }

  if (ipAddress !== null) {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recent = await prisma.inquirySubmissionAttempt.count({
      where: { ipAddress, createdAt: { gte: hourAgo } },
    });

    if (recent >= settings.maxSubmissionsPerHour) {
      return { accepted: false, reason: "rate-limit" };
    }
  }

  return ACCEPTED;
}

/**
 * Kabul edilen gönderimi kaydeder.
 *
 * Yalnızca kontrollerden geçen gönderimler yazılır: reddedilenler de yazılsaydı
 * tekrar gönderim penceresi kendi kendini uzatır, kullanıcı hiç kayıt
 * oluşmadan bloke kalırdı.
 */
export async function recordSubmissionAttempt(
  ipAddress: string | null,
  contentHash: string,
): Promise<void> {
  await prisma.inquirySubmissionAttempt.create({ data: { ipAddress, contentHash } });
}
