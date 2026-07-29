import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Yönlendirme ve işlem kaydı entegrasyon testleri
 * (şartname 20.4, 24.7, 27.7, 28.19, 28.20).
 */

const sessionCookie: { value: string | undefined } = { value: undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      sessionCookie.value === undefined ? undefined : { name, value: sessionCookie.value },
    set: () => undefined,
    delete: () => undefined,
  }),
  headers: async () =>
    new Headers({ "x-forwarded-for": "203.0.113.5", "user-agent": "test-agent" }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { prisma } = await import("@/lib/db/client");
const { recordPathChanges, resolveRedirect } = await import("@/server/redirects/service");
const { createCategory, updateCategory } = await import("@/server/categories/service");
const { createProduct, updateProduct, archiveProduct } = await import("@/server/products/service");
const { createBrand, updateBrand } = await import("@/server/brands/service");
const { listAuditLogs } = await import("@/server/audit/queries");

type ProductInput = Parameters<typeof createProduct>[0];

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Aşama 11 Testi",
      username: `seo-${randomBytes(4).toString("hex")}`,
      email: `seo-${randomBytes(4).toString("hex")}@ornek.test`,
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

function categoryInput(overrides: Record<string, unknown> = {}) {
  return {
    nameTr: "Tesisat",
    nameEn: "Plumbing",
    slugTr: "tesisat",
    slugEn: "plumbing",
    parentId: null,
    shortDescriptionTr: "",
    shortDescriptionEn: "",
    seoTitleTr: "",
    seoTitleEn: "",
    seoDescriptionTr: "",
    seoDescriptionEn: "",
    imageMediaId: null,
    isActive: true,
    showOnHome: false,
    sortOrder: 0,
    ...overrides,
  };
}

function productInput(categoryId: string, overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    nameTr: "PVC Boru",
    nameEn: "PVC Pipe",
    slugTr: "pvc-boru",
    slugEn: "pvc-pipe",
    categoryId,
    brandId: null,
    sku: null,
    externalId: null,
    stockStatus: "IN_STOCK",
    salesUnit: "PIECE",
    customUnitTr: null,
    customUnitEn: null,
    shortDescriptionTr: "Kısa",
    shortDescriptionEn: "Short",
    descriptionTr: "",
    descriptionEn: "",
    usageAreasTr: [],
    usageAreasEn: [],
    seoTitleTr: "",
    seoTitleEn: "",
    seoDescriptionTr: "",
    seoDescriptionEn: "",
    images: [],
    specifications: [],
    isFeatured: false,
    isActive: true,
    publicationStatus: "DRAFT",
    sortOrder: 0,
    ...overrides,
  } as ProductInput;
}

async function clearAll() {
  await prisma.auditLog.deleteMany();
  await prisma.redirect.deleteMany();
  await prisma.productSpecification.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brandTranslation.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.categoryTranslation.deleteMany();
  await prisma.category.deleteMany();
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await clearAll();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await clearAll();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.$disconnect();
});

describe("yönlendirme çözümlemesi", () => {
  it("kayıtlı yönlendirmeyi bulur", async () => {
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/urunler/eski", to: "/tr/urunler/yeni" }]);
    });

    expect(await resolveRedirect("/tr/urunler/eski")).toBe("/tr/urunler/yeni");
  });

  it("kaydı olmayan adres için null döner", async () => {
    expect(await resolveRedirect("/tr/urunler/yok")).toBeNull();
  });

  it("pasif yönlendirmeyi uygulamaz", async () => {
    await prisma.redirect.create({
      data: { sourcePath: "/tr/eski", destinationPath: "/tr/yeni", isActive: false },
    });

    expect(await resolveRedirect("/tr/eski")).toBeNull();
  });

  it("iki kez değişen adreste zincir oluşturmaz", async () => {
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/a", to: "/tr/b" }]);
    });
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/b", to: "/tr/c" }]);
    });

    // Her iki eski adres de doğrudan son adrese gitmelidir.
    expect(await resolveRedirect("/tr/a")).toBe("/tr/c");
    expect(await resolveRedirect("/tr/b")).toBe("/tr/c");

    const rows = await prisma.redirect.findMany();
    expect(rows.every((row) => row.destinationPath === "/tr/c")).toBe(true);
  });

  it("kendine dönen yönlendirme bırakmaz", async () => {
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/a", to: "/tr/b" }]);
    });
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/b", to: "/tr/a" }]);
    });

    // A→B kaydı silinir; A adresi tekrar geçerli olduğu için yönlendirme yok.
    expect(await resolveRedirect("/tr/a")).toBeNull();
  });

  it("elle oluşturulmuş döngüde yönlendirme uygulamaz", async () => {
    await prisma.redirect.createMany({
      data: [
        { sourcePath: "/tr/x", destinationPath: "/tr/y" },
        { sourcePath: "/tr/y", destinationPath: "/tr/x" },
      ],
    });

    expect(await resolveRedirect("/tr/x")).toBeNull();
    expect(await resolveRedirect("/tr/y")).toBeNull();
  });

  it("adres değişmemişse kayıt oluşturmaz", async () => {
    await prisma.$transaction(async (tx) => {
      await recordPathChanges(tx, [{ from: "/tr/ayni", to: "/tr/ayni" }]);
    });

    expect(await prisma.redirect.count()).toBe(0);
  });
});

describe("slug değişikliği yönlendirmeleri", () => {
  it("ürün adresi değişince eski adres yönlendirilir", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());
    const productId = await createProduct(productInput(categoryId));

    await updateProduct(
      productId,
      productInput(categoryId, { slugTr: "pvc-boru-yeni", slugEn: "pvc-pipe-new" }),
    );

    expect(await resolveRedirect("/tr/urunler/tesisat/pvc-boru")).toBe(
      "/tr/urunler/tesisat/pvc-boru-yeni",
    );
    // TR ve EN yolları birbirinden bağımsızdır.
    expect(await resolveRedirect("/en/products/plumbing/pvc-pipe")).toBe(
      "/en/products/plumbing/pvc-pipe-new",
    );
  });

  it("kategori adresi değişince kategori ve ürün adresleri yönlendirilir", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());
    await createProduct(productInput(categoryId));

    await updateCategory(
      categoryId,
      categoryInput({ slugTr: "tesisat-yeni", slugEn: "plumbing-new" }),
    );

    // Kategori adresi (şartname 20.4).
    expect(await resolveRedirect("/tr/urunler/tesisat")).toBe("/tr/urunler/tesisat-yeni");

    // Kategorideki ürünlerin adresi de taşınır (şartname 24.7).
    expect(await resolveRedirect("/tr/urunler/tesisat/pvc-boru")).toBe(
      "/tr/urunler/tesisat-yeni/pvc-boru",
    );
    expect(await resolveRedirect("/en/products/plumbing/pvc-pipe")).toBe(
      "/en/products/plumbing-new/pvc-pipe",
    );
  });

  it("yalnızca Türkçe slug değişirse İngilizce adres etkilenmez", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());

    await updateCategory(categoryId, categoryInput({ slugTr: "tesisat-yeni" }));

    expect(await resolveRedirect("/tr/urunler/tesisat")).toBe("/tr/urunler/tesisat-yeni");
    expect(await resolveRedirect("/en/products/plumbing")).toBeNull();
  });

  it("slug değişmemişse yönlendirme kaydı oluşmaz", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());
    await updateCategory(categoryId, categoryInput({ nameTr: "Tesisat Ürünleri" }));

    expect(await prisma.redirect.count()).toBe(0);
  });
});

describe("işlem kaydı", () => {
  it("ürün oluşturma, düzenleme, yayınlama ve arşivlemeyi kaydeder", async () => {
    const admin = await signIn();

    const categoryId = await createCategory(categoryInput());
    const productId = await createProduct(productInput(categoryId));

    await updateProduct(productId, productInput(categoryId, { nameTr: "PVC Boru 2" }));
    await updateProduct(
      productId,
      productInput(categoryId, { nameTr: "PVC Boru 2", publicationStatus: "PUBLISHED" }),
    );
    await archiveProduct(productId);

    const actions = (
      await prisma.auditLog.findMany({ orderBy: { createdAt: "asc" }, select: { action: true } })
    ).map((row) => row.action);

    expect(actions).toContain("category.create");
    expect(actions).toContain("product.create");
    expect(actions).toContain("product.update");
    expect(actions).toContain("product.publish");
    expect(actions).toContain("product.archive");

    const created = await prisma.auditLog.findFirstOrThrow({ where: { action: "product.create" } });

    expect(created.adminUserId).toBe(admin.id);
    expect(created.entityType).toBe("Product");
    expect(created.entityId).toBe(productId);
    expect(created.entityLabel).toBe("PVC Boru");
    expect(created.ipAddress).toBe("203.0.113.5");
  });

  it("marka değişikliklerini kaydeder", async () => {
    await signIn();

    const brandId = await createBrand({
      name: "Örnek Marka",
      slug: "ornek-marka",
      websiteUrl: null,
      descriptionTr: "",
      descriptionEn: "",
      logoMediaId: null,
      isActive: true,
      sortOrder: 0,
    });

    await updateBrand(brandId, {
      name: "Örnek Marka 2",
      slug: "ornek-marka",
      websiteUrl: null,
      descriptionTr: "",
      descriptionEn: "",
      logoMediaId: null,
      isActive: true,
      sortOrder: 0,
    });

    const actions = (await prisma.auditLog.findMany({ select: { action: true } })).map(
      (row) => row.action,
    );

    expect(actions).toContain("brand.create");
    expect(actions).toContain("brand.update");
  });

  it("kayıtta parola veya jeton bulunmaz", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());
    await createProduct(productInput(categoryId));

    const logs = await prisma.auditLog.findMany();
    const serialized = JSON.stringify(logs).toLowerCase();

    expect(serialized).not.toContain("test-ozet");
    expect(serialized).not.toContain(sessionCookie.value?.toLowerCase() ?? "___");
  });

  it("kayıtlar yetkisiz kullanıcıya listelenmez", async () => {
    await expect(
      listAuditLogs({ action: null, entityType: "", search: "", page: 1 }),
    ).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("kayıtları filtreler ve sayfalar", async () => {
    await signIn();

    const categoryId = await createCategory(categoryInput());
    await createProduct(productInput(categoryId));

    const all = await listAuditLogs({ action: null, entityType: "", search: "", page: 1 });
    expect(all.total).toBe(2);

    const onlyProducts = await listAuditLogs({
      action: "product.create",
      entityType: "",
      search: "",
      page: 1,
    });

    expect(onlyProducts.total).toBe(1);
    expect(onlyProducts.items[0]?.entityLabel).toBe("PVC Boru");

    const byType = await listAuditLogs({
      action: null,
      entityType: "Category",
      search: "",
      page: 1,
    });

    expect(byType.total).toBe(1);

    const bySearch = await listAuditLogs({
      action: null,
      entityType: "",
      search: "PVC",
      page: 1,
    });

    expect(bySearch.total).toBe(1);
  });
});
