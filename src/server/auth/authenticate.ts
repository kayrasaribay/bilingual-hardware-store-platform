import { prisma } from "@/lib/db/client";

import { recordAudit } from "@/server/audit/service";

import { clearFailedAttempts, isLoginBlocked, recordLoginAttempt } from "./login-attempts";
import { hashPassword, verifyPassword } from "./password";
import { createSession } from "./session";
import { loginSchema } from "./schemas";

/**
 * Giriş iş mantığı. Arayüz bileşenleri bu servisi çağırır; doğrulama, oran
 * sınırlama ve oturum açma adımları tek noktada toplanır (şartname 34.4).
 */

export type LoginResult =
  { success: true } | { success: false; message: string; fieldErrors?: Record<string, string[]> };

/**
 * Kullanıcı bulunamadığında da parola doğrulaması yapılır. Böylece yanıt süresi
 * üzerinden "bu kullanıcı var mı" bilgisi sızmaz.
 */
let dummyHashPromise: Promise<string> | null = null;

function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword("gecersiz-parola-yer-tutucu");
  return dummyHashPromise;
}

type LoginContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function login(input: unknown, context: LoginContext): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Gönderilen bilgilerde hata var.",
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  const { identifier, password } = parsed.data;
  const attemptContext = { identifier, ...context };

  if (await isLoginBlocked(attemptContext)) {
    return {
      success: false,
      message: "Çok fazla başarısız deneme yapıldı. Lütfen bir süre sonra tekrar deneyin.",
    };
  }

  const normalizedIdentifier = identifier.toLowerCase();

  const adminUser = await prisma.adminUser.findFirst({
    where: {
      OR: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }],
    },
  });

  const passwordMatches = adminUser
    ? await verifyPassword(adminUser.passwordHash, password)
    : await verifyPassword(await getDummyHash(), password);

  // Pasif hesap giriş yapamaz (şartname 30.3).
  if (!adminUser || !passwordMatches || !adminUser.isActive) {
    await recordLoginAttempt(attemptContext, false);

    // Parola hiçbir biçimde kaydedilmez; yalnızca denenen kullanıcı adı.
    await recordAudit({
      action: "auth.login_failed",
      entityType: "AdminUser",
      entityId: adminUser?.id ?? null,
      adminUserId: null,
      after: { identifier: normalizedIdentifier },
    });

    return {
      success: false,
      message: "Kullanıcı adı veya parola hatalı.",
    };
  }

  await recordLoginAttempt(attemptContext, true);
  await clearFailedAttempts(identifier);

  await prisma.adminUser.update({
    where: { id: adminUser.id },
    data: { lastLoginAt: new Date() },
  });

  await createSession(adminUser.id, context);

  await recordAudit({
    action: "auth.login",
    entityType: "AdminUser",
    entityId: adminUser.id,
    entityLabel: adminUser.username,
    adminUserId: adminUser.id,
  });

  return { success: true };
}

/** Zod hatalarını alan bazlı sözlüğe çevirir. */
function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of issues) {
    const field = String(issue.path[0] ?? "form");
    fieldErrors[field] = [...(fieldErrors[field] ?? []), issue.message];
  }

  return fieldErrors;
}
