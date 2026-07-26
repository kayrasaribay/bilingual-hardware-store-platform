import { prisma } from "@/lib/db/client";

/**
 * Giriş denemesi oran sınırlaması ve başarısız giriş logu (şartname 27.2).
 * Parola veya başka hassas bilgi kaydedilmez (şartname 32.1).
 */

/** Sayım penceresi. */
const WINDOW_MS = 15 * 60 * 1000;

/** Aynı kullanıcı adı için pencere içinde izin verilen başarısız deneme sayısı. */
const MAX_FAILURES_PER_IDENTIFIER = 5;

/** Aynı IP adresi için pencere içinde izin verilen başarısız deneme sayısı. */
const MAX_FAILURES_PER_IP = 20;

export type AttemptContext = {
  identifier: string;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function recordLoginAttempt(
  context: AttemptContext,
  successful: boolean,
): Promise<void> {
  await prisma.loginAttempt.create({
    data: {
      identifier: context.identifier.toLowerCase(),
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
      successful,
    },
  });
}

/** Deneme sınırı aşıldıysa true döner. */
export async function isLoginBlocked(context: AttemptContext): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);

  const failuresForIdentifier = await prisma.loginAttempt.count({
    where: {
      identifier: context.identifier.toLowerCase(),
      successful: false,
      createdAt: { gte: since },
    },
  });

  if (failuresForIdentifier >= MAX_FAILURES_PER_IDENTIFIER) {
    return true;
  }

  if (!context.ipAddress) {
    return false;
  }

  const failuresForIp = await prisma.loginAttempt.count({
    where: {
      ipAddress: context.ipAddress,
      successful: false,
      createdAt: { gte: since },
    },
  });

  return failuresForIp >= MAX_FAILURES_PER_IP;
}

/** Başarılı girişten sonra kullanıcının başarısız denemeleri temizlenir. */
export async function clearFailedAttempts(identifier: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({
    where: { identifier: identifier.toLowerCase(), successful: false },
  });
}
