import { createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { AdminUser } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";

/**
 * Oturum yönetimi (şartname 27.2).
 *
 * Çerezde yalnızca rastgele bir jeton taşınır; veritabanında jetonun SHA-256
 * özeti saklanır. Böylece veritabanı okunsa bile geçerli oturum jetonu elde
 * edilemez ve gerektiğinde bir yöneticinin tüm oturumları sonlandırılabilir.
 */

export const SESSION_COOKIE_NAME = "yapi_market_admin_session";

/** Oturum süresi. Süre dolduğunda yeniden giriş gerekir. */
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

/** lastUsedAt alanı her istekte değil, bu aralıktan eskiyse güncellenir. */
const LAST_USED_REFRESH_MS = 15 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type SessionContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

/** Yeni oturum açar ve çerezi yazar. Yalnızca sunucu eylemlerinden çağrılabilir. */
export async function createSession(adminUserId: string, context: SessionContext): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.adminSession.create({
    data: {
      tokenHash: hashToken(token),
      adminUserId,
      expiresAt,
      ipAddress: context.ipAddress ?? null,
      userAgent: context.userAgent ?? null,
    },
  });

  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Geçerli oturumun yöneticisini döndürür, oturum yoksa null.
 * Süresi dolmuş veya pasif hesaba ait oturumlar temizlenir.
 */
export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { adminUser: true },
  });

  if (!session) {
    return null;
  }

  const isExpired = session.expiresAt.getTime() <= Date.now();

  if (isExpired || !session.adminUser.isActive) {
    await prisma.adminSession.delete({ where: { id: session.id } });
    return null;
  }

  if (Date.now() - session.lastUsedAt.getTime() > LAST_USED_REFRESH_MS) {
    await prisma.adminSession.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date() },
    });
  }

  return session.adminUser;
}

/**
 * Yetkilendirme kontrolü. Her yönetim sayfası ve sunucu eylemi bunu ayrı ayrı
 * çağırmalıdır; tek başına yerleşim (layout) kontrolüne güvenilmez (şartname 27.3).
 */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

/** Oturumu kapatır: veritabanı kaydını siler ve çerezi kaldırır. */
export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.adminSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

/** Bir yöneticinin tüm oturumlarını sonlandırır (parola değişiminde kullanılır). */
export async function destroyAllSessionsForAdmin(adminUserId: string): Promise<void> {
  await prisma.adminSession.deleteMany({ where: { adminUserId } });
}
