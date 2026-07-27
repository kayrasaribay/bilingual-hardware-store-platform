import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Görsel yükleme servisi testleri (şartname 23.2, 27.5).
 * Yetkilendirme, dosya türü ve boyut denetimleri gerçek veritabanına karşı
 * doğrulanır; dosyalar yerel depolama adaptörüne yazılır.
 */

const sessionCookie: { value: string | undefined } = { value: undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      sessionCookie.value === undefined ? undefined : { name, value: sessionCookie.value },
    set: () => undefined,
    delete: () => undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { prisma } = await import("@/lib/db/client");
const { uploadImage } = await import("@/server/media/service");
const { getStorageAdapter } = await import("@/server/media/storage");

/** Küçük ama geçerli bir PNG dosyası. */
const PNG_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
    "1f15c4890000000a49444154789c6300010000050001" +
    "0d0a2db40000000049454e44ae426082",
  "hex",
);

function pngFile(name = "logo.png", type = "image/png"): File {
  return new File([new Uint8Array(PNG_BYTES)], name, { type });
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Medya Testi",
      username: `medya-${randomBytes(4).toString("hex")}`,
      email: `medya-${randomBytes(4).toString("hex")}@ornek.test`,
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

/** Test sırasında diske yazılan dosyalar sonradan temizlenir. */
const createdKeys: string[] = [];

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.mediaAsset.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  const storage = getStorageAdapter();

  for (const key of createdKeys) {
    await storage.remove(key).catch(() => undefined);
  }

  await prisma.mediaAsset.deleteMany();
  await prisma.$disconnect();
});

describe("görsel yükleme yetkilendirmesi", () => {
  it("oturum yokken yüklemeyi reddeder", async () => {
    await expect(uploadImage(pngFile())).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.mediaAsset.count()).toBe(0);
  });
});

describe("görsel yükleme doğrulaması", () => {
  it("izin verilmeyen dosya türünü reddeder", async () => {
    await signIn();

    const file = new File([new Uint8Array([1, 2, 3])], "zararli.svg", { type: "image/svg+xml" });
    const result = await uploadImage(file);

    expect(result.success).toBe(false);
    expect(await prisma.mediaAsset.count()).toBe(0);
  });

  it("MIME türü uygun olsa da uzantı uygun değilse reddeder", async () => {
    await signIn();

    const result = await uploadImage(pngFile("script.exe"));

    expect(result.success).toBe(false);
    expect(await prisma.mediaAsset.count()).toBe(0);
  });

  it("boş dosyayı reddeder", async () => {
    await signIn();

    const result = await uploadImage(new File([], "bos.png", { type: "image/png" }));

    expect(result.success).toBe(false);
  });

  it("boyut sınırını aşan dosyayı reddeder", async () => {
    await signIn();

    const big = new File([new Uint8Array(6 * 1024 * 1024)], "buyuk.png", { type: "image/png" });
    const result = await uploadImage(big);

    expect(result.success).toBe(false);
    expect(await prisma.mediaAsset.count()).toBe(0);
  });
});

describe("başarılı görsel yükleme", () => {
  it("kaydı oluşturur ve dosya adını güvenli biçimde yeniden üretir", async () => {
    const admin = await signIn();

    const result = await uploadImage(pngFile("../../gizli dosya.png"));

    expect(result.success).toBe(true);

    if (!result.success) {
      return;
    }

    createdKeys.push(result.mediaAsset.storageKey);

    // Kullanıcının verdiği ad depolama anahtarında kullanılmaz.
    expect(result.mediaAsset.storageKey).not.toContain("..");
    expect(result.mediaAsset.storageKey).not.toContain(" ");
    expect(result.mediaAsset.storageKey.endsWith(".png")).toBe(true);
    expect(result.mediaAsset.storageProvider).toBe("local");
    expect(result.mediaAsset.createdByAdminId).toBe(admin.id);
    expect(result.mediaAsset.sizeBytes).toBe(PNG_BYTES.byteLength);
  });

  it("yüklenen dosya depolamadan okunabilir", async () => {
    await signIn();

    const result = await uploadImage(pngFile());
    expect(result.success).toBe(true);

    if (!result.success) {
      return;
    }

    createdKeys.push(result.mediaAsset.storageKey);

    const stored = await getStorageAdapter().read(result.mediaAsset.storageKey);
    expect(Buffer.from(stored).equals(PNG_BYTES)).toBe(true);
  });
});
