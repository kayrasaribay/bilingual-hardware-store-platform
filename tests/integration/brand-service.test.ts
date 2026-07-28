import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Marka servisi entegrasyon testleri (şartname 13.3, 18.6).
 * Bağlı ürünü olan markanın silinmemesi burada doğrulanır.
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
const { createBrand, deleteBrand, getBrandDetail, listBrands, reorderBrands, updateBrand } =
  await import("@/server/brands/service");

function input(overrides: Record<string, unknown> = {}) {
  return {
    name: "Örnek Marka",
    slug: "ornek-marka",
    websiteUrl: null,
    descriptionTr: "",
    descriptionEn: "",
    logoMediaId: null,
    isActive: true,
    sortOrder: 0,
    ...overrides,
  } as Parameters<typeof createBrand>[0];
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Marka Testi",
      username: `marka-${randomBytes(4).toString("hex")}`,
      email: `marka-${randomBytes(4).toString("hex")}@ornek.test`,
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
}

/** Marka silme testi için bağlı ürün gerekir; ürünün kategorisi zorunludur. */
async function createProductWithBrand(brandId: string) {
  const category = await prisma.category.create({
    data: {
      translations: {
        create: [
          { locale: "TR", name: "Tesisat", slug: "tesisat" },
          { locale: "EN", name: "Plumbing", slug: "plumbing" },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      categoryId: category.id,
      brandId,
      translations: { create: [{ locale: "TR", name: "Örnek ürün", slug: "ornek-urun" }] },
    },
  });
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("marka yetkilendirmesi", () => {
  it("oturum yokken marka oluşturmayı reddeder", async () => {
    await expect(createBrand(input())).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.brand.count()).toBe(0);
  });
});

describe("marka oluşturma ve güncelleme", () => {
  it("iki dilde açıklamayla kaydeder", async () => {
    await signIn();

    const id = await createBrand(input({ descriptionTr: "Türkçe", descriptionEn: "English" }));
    const detail = await getBrandDetail(id);

    expect(detail?.name).toBe("Örnek Marka");
    expect(detail?.descriptionTr).toBe("Türkçe");
    expect(detail?.descriptionEn).toBe("English");
  });

  it("kullanılmış slug'ı reddeder", async () => {
    await signIn();
    await createBrand(input());

    await expect(createBrand(input({ name: "İkinci" }))).rejects.toThrow(
      "Bu slug başka bir markada kullanılıyor.",
    );
  });

  it("markayı pasife alabilir", async () => {
    await signIn();
    const id = await createBrand(input());

    await updateBrand(id, input({ isActive: false }));

    expect((await listBrands())[0]?.isActive).toBe(false);
  });
});

describe("marka silme koruması", () => {
  it("bağlı ürünü olan markayı silmez ve ürün sayısını bildirir", async () => {
    await signIn();
    const id = await createBrand(input());
    await createProductWithBrand(id);

    await expect(deleteBrand(id)).rejects.toThrow("bağlı 1 ürün var");
    expect(await prisma.brand.count()).toBe(1);
  });

  it("bağlı ürünü olmayan markayı siler", async () => {
    await signIn();
    const id = await createBrand(input());

    await deleteBrand(id);

    expect(await prisma.brand.count()).toBe(0);
    expect(await prisma.brandTranslation.count()).toBe(0);
  });

  it("listede bağlı ürün sayısını gösterir", async () => {
    await signIn();
    const id = await createBrand(input());
    await createProductWithBrand(id);

    expect((await listBrands())[0]?.productCount).toBe(1);
  });
});

describe("marka sıralaması", () => {
  it("verilen sırayı kaydeder", async () => {
    await signIn();
    const first = await createBrand(input());
    const second = await createBrand(input({ name: "İkinci", slug: "ikinci" }));

    await reorderBrands([second, first]);

    expect((await listBrands()).map((brand) => brand.id)).toEqual([second, first]);
  });

  it("eksik kimlik listesinde sıralamayı değiştirmez", async () => {
    await signIn();
    const first = await createBrand(input());
    await createBrand(input({ name: "İkinci", slug: "ikinci" }));

    await expect(reorderBrands([first])).rejects.toThrow(
      "Sıralama listesi mevcut markalarla eşleşmiyor.",
    );
  });

  it("oturum yokken sıralama değiştirilemez", async () => {
    await signIn();
    const first = await createBrand(input());
    const second = await createBrand(input({ name: "İkinci", slug: "ikinci" }));
    sessionCookie.value = undefined;

    await expect(reorderBrands([second, first])).rejects.toThrow("REDIRECT:/admin/login");
  });
});
