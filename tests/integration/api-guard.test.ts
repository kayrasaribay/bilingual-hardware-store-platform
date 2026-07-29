import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * API uçlarının yetkilendirmesi (şartname 27.3, 29.4, 32.2).
 *
 * İndirme ve veri uçlarında oturumsuz istek giriş sayfasına yönlendirilmez,
 * 403 döner; böylece bir dosya indirme isteği sessizce HTML sayfasına dönüşmez.
 */

const sessionCookie: { value: string | undefined } = { value: undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      sessionCookie.value === undefined ? undefined : { name, value: sessionCookie.value },
    set: () => undefined,
    delete: () => undefined,
  }),
  headers: async () => new Headers(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { prisma } = await import("@/lib/db/client");
const { requireAdminForApi } = await import("@/server/auth/api-guard");

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "API Testi",
      username: `api-${randomBytes(4).toString("hex")}`,
      email: `api-${randomBytes(4).toString("hex")}@ornek.test`,
      passwordHash: "test-ozet",
    },
  });

  const token = randomBytes(32).toString("base64url");

  await prisma.adminSession.create({
    data: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
      adminUserId: admin.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  sessionCookie.value = token;
  return admin;
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.$disconnect();
});

describe("API yetkilendirme koruması", () => {
  it("oturum yokken 403 döndürür", async () => {
    const result = await requireAdminForApi();

    expect("response" in result).toBe(true);

    if (!("response" in result)) {
      return;
    }

    expect(result.response.status).toBe(403);

    const body = (await result.response.json()) as { code: string; message: string };

    expect(body.code).toBe("FORBIDDEN");
    // Kullanıcıya teknik ayrıntı veya yığın izi gösterilmez (şartname 29.4).
    expect(body.message).not.toContain("Error");
  });

  it("oturum yokken yönlendirme yapmaz", async () => {
    // `requireAdmin()` giriş sayfasına yönlendirir; API korumasında bu olmamalı.
    await expect(requireAdminForApi()).resolves.toBeDefined();
  });

  it("süresi dolmuş oturumu reddeder", async () => {
    const admin = await prisma.adminUser.create({
      data: {
        fullName: "Süresi Dolmuş",
        username: `eski-${randomBytes(4).toString("hex")}`,
        email: `eski-${randomBytes(4).toString("hex")}@ornek.test`,
        passwordHash: "test-ozet",
      },
    });

    const token = randomBytes(32).toString("base64url");

    await prisma.adminSession.create({
      data: {
        tokenHash: createHash("sha256").update(token).digest("hex"),
        adminUserId: admin.id,
        expiresAt: new Date(Date.now() - 1000),
      },
    });

    sessionCookie.value = token;

    const result = await requireAdminForApi();

    expect("response" in result && result.response.status).toBe(403);
  });

  it("pasif yöneticinin oturumunu reddeder", async () => {
    const admin = await signIn();
    await prisma.adminUser.update({ where: { id: admin.id }, data: { isActive: false } });

    const result = await requireAdminForApi();

    expect("response" in result && result.response.status).toBe(403);
  });

  it("geçerli oturumda yöneticiyi döndürür", async () => {
    const admin = await signIn();
    const result = await requireAdminForApi();

    expect("admin" in result).toBe(true);
    expect("admin" in result && result.admin.id).toBe(admin.id);
  });
});
