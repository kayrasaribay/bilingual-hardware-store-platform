import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Kategori servisi entegrasyon testleri (şartname 18.5, 39.2).
 * Hiyerarşi sınırı, slug benzersizliği ve silme koruması gerçek veritabanına
 * karşı doğrulanır.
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
const {
  createCategory,
  deleteCategory,
  getCategoryDetail,
  listCategoryTree,
  reorderCategories,
  updateCategory,
} = await import("@/server/categories/service");

/** Şemadan geçmiş bir kategori girdisi üretir. */
function input(overrides: Record<string, unknown> = {}) {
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
  } as Parameters<typeof createCategory>[0];
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Kategori Testi",
      username: `kategori-${randomBytes(4).toString("hex")}`,
      email: `kategori-${randomBytes(4).toString("hex")}@ornek.test`,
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

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.redirect.deleteMany();
  await prisma.product.deleteMany();
  await prisma.categoryTranslation.deleteMany();
  await prisma.category.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("kategori yetkilendirmesi", () => {
  it("oturum yokken kategori oluşturmayı reddeder", async () => {
    await expect(createCategory(input())).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.category.count()).toBe(0);
  });

  it("oturum yokken silmeyi reddeder", async () => {
    await signIn();
    const id = await createCategory(input());
    sessionCookie.value = undefined;

    await expect(deleteCategory(id)).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.category.count()).toBe(1);
  });
});

describe("kategori oluşturma", () => {
  it("iki dilde çeviriyle birlikte kaydeder", async () => {
    await signIn();

    const id = await createCategory(input({ shortDescriptionTr: "Tesisat ürünleri" }));
    const detail = await getCategoryDetail(id);

    expect(detail?.nameTr).toBe("Tesisat");
    expect(detail?.nameEn).toBe("Plumbing");
    expect(detail?.slugEn).toBe("plumbing");
    expect(detail?.shortDescriptionTr).toBe("Tesisat ürünleri");
    expect(await prisma.categoryTranslation.count({ where: { categoryId: id } })).toBe(2);
  });

  it("aynı dilde kullanılmış slug'ı reddeder", async () => {
    await signIn();
    await createCategory(input());

    await expect(
      createCategory(input({ nameTr: "Başka", nameEn: "Other", slugEn: "other" })),
    ).rejects.toThrow("Bu slug başka bir kategoride kullanılıyor.");

    expect(await prisma.category.count()).toBe(1);
  });

  it("farklı dillerde aynı slug'a izin verir", async () => {
    await signIn();
    await createCategory(input({ slugTr: "boya", slugEn: "paint" }));

    const id = await createCategory(
      input({ nameTr: "Paint", nameEn: "Boya", slugTr: "paint", slugEn: "boya" }),
    );

    expect(id).toBeTruthy();
  });
});

describe("kategori hiyerarşisi", () => {
  it("alt kategori oluşturur", async () => {
    await signIn();
    const parentId = await createCategory(input());

    const childId = await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );

    const tree = await listCategoryTree();

    expect(tree).toHaveLength(1);
    expect(tree[0]?.children.map((child) => child.id)).toEqual([childId]);
  });

  it("üçüncü seviyeyi engeller", async () => {
    await signIn();
    const parentId = await createCategory(input());
    const childId = await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );

    await expect(
      createCategory(
        input({
          nameTr: "Torunu",
          nameEn: "Grandchild",
          slugTr: "torunu",
          slugEn: "grandchild",
          parentId: childId,
        }),
      ),
    ).rejects.toThrow("En fazla iki seviye kategori oluşturulabilir.");
  });

  it("kategoriyi kendi altına taşımayı engeller", async () => {
    await signIn();
    const id = await createCategory(input());

    await expect(updateCategory(id, input({ parentId: id }))).rejects.toThrow(
      "Bir kategori kendi altına taşınamaz.",
    );
  });

  it("alt kategorisi olan kategoriyi başka kategorinin altına taşımayı engeller", async () => {
    await signIn();
    const parentId = await createCategory(input());
    await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );
    const otherId = await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );

    await expect(updateCategory(parentId, input({ parentId: otherId }))).rejects.toThrow(
      "Alt kategorisi olan bir kategori başka bir kategorinin altına taşınamaz.",
    );
  });
});

describe("kategori güncelleme", () => {
  it("kendi slug'ını korumasına izin verir", async () => {
    await signIn();
    const id = await createCategory(input());

    await updateCategory(id, input({ nameTr: "Tesisat Ürünleri" }));

    expect((await getCategoryDetail(id))?.nameTr).toBe("Tesisat Ürünleri");
  });
});

describe("kategori silme koruması", () => {
  it("alt kategorisi olan kategoriyi silmez", async () => {
    await signIn();
    const parentId = await createCategory(input());
    await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );

    await expect(deleteCategory(parentId)).rejects.toThrow("1 alt kategorisi var");
    expect(await prisma.category.count()).toBe(2);
  });

  it("bağlı ürünü olan kategoriyi silmez", async () => {
    await signIn();
    const id = await createCategory(input());

    await prisma.product.create({
      data: {
        categoryId: id,
        translations: { create: [{ locale: "TR", name: "Örnek ürün", slug: "ornek-urun" }] },
      },
    });

    await expect(deleteCategory(id)).rejects.toThrow("bağlı 1 ürün var");
    expect(await prisma.category.count()).toBe(1);
  });

  it("bağımlılığı olmayan kategoriyi siler", async () => {
    await signIn();
    const id = await createCategory(input());

    await deleteCategory(id);

    expect(await prisma.category.count()).toBe(0);
    expect(await prisma.categoryTranslation.count()).toBe(0);
  });
});

describe("kategori silerken ürün taşıma", () => {
  /** Silinecek kategoriye bağlı bir ürün oluşturur. */
  async function addProduct(categoryId: string, slug = "ornek-urun") {
    return prisma.product.create({
      data: {
        categoryId,
        translations: { create: [{ locale: "TR", name: "Örnek ürün", slug }] },
      },
      select: { id: true },
    });
  }

  it("hedef kategori seçilmezse silmeyi reddeder", async () => {
    await signIn();
    const id = await createCategory(input());
    await addProduct(id);

    await expect(deleteCategory(id)).rejects.toThrow("ürünlerin taşınacağı kategoriyi seçin");
    expect(await prisma.category.count()).toBe(1);
    expect(await prisma.product.count()).toBe(1);
  });

  it("ürünleri hedefe taşır ve kategoriyi siler", async () => {
    await signIn();
    const id = await createCategory(input());
    const targetId = await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );
    const product = await addProduct(id);

    await deleteCategory(id, targetId);

    expect(await prisma.category.count()).toBe(1);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).categoryId).toBe(
      targetId,
    );
  });

  it("hedef silinen kategorinin kendisi olamaz", async () => {
    await signIn();
    const id = await createCategory(input());
    await addProduct(id);

    await expect(deleteCategory(id, id)).rejects.toThrow("Ürünler silinen kategoriye taşınamaz.");
    expect(await prisma.category.count()).toBe(1);
  });

  it("pasif kategoriye taşımayı reddeder", async () => {
    await signIn();
    const id = await createCategory(input());
    const targetId = await createCategory(
      input({
        nameTr: "Boya",
        nameEn: "Paint",
        slugTr: "boya",
        slugEn: "paint",
        isActive: false,
      }),
    );
    await addProduct(id);

    await expect(deleteCategory(id, targetId)).rejects.toThrow(
      "Ürünler pasif bir kategoriye taşınamaz.",
    );
    expect(await prisma.category.count()).toBe(2);
  });

  it("bulunmayan hedef kategoride hiçbir ürün taşınmaz", async () => {
    await signIn();
    const id = await createCategory(input());
    const product = await addProduct(id);

    await expect(deleteCategory(id, "11111111-1111-4111-8111-111111111111")).rejects.toThrow(
      "Seçilen hedef kategori bulunamadı.",
    );

    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).categoryId).toBe(
      id,
    );
  });

  it("alt kategorisi olan kategori ürün taşınsa da silinmez", async () => {
    await signIn();
    const parentId = await createCategory(input());
    await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );
    const targetId = await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );
    await addProduct(parentId);

    await expect(deleteCategory(parentId, targetId)).rejects.toThrow("alt kategorisi var");
    expect(await prisma.category.count()).toBe(3);
  });

  it("oturum yokken taşıma yapılamaz", async () => {
    await signIn();
    const id = await createCategory(input());
    const targetId = await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );
    const product = await addProduct(id);
    sessionCookie.value = undefined;

    await expect(deleteCategory(id, targetId)).rejects.toThrow("REDIRECT:/admin/login");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).categoryId).toBe(
      id,
    );
  });
});

describe("kategori sıralaması", () => {
  it("verilen sırayı kaydeder", async () => {
    await signIn();
    const first = await createCategory(input());
    const second = await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );

    await reorderCategories(null, [second, first]);

    const rows = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });

    expect(rows.map((row) => row.id)).toEqual([second, first]);
  });

  it("eksik kimlik listesinde sıralamayı değiştirmez", async () => {
    await signIn();
    const first = await createCategory(input());
    await createCategory(
      input({ nameTr: "Boya", nameEn: "Paint", slugTr: "boya", slugEn: "paint" }),
    );

    await expect(reorderCategories(null, [first])).rejects.toThrow(
      "Sıralama listesi bu seviyedeki kategorilerle eşleşmiyor.",
    );
  });

  it("başka seviyeye ait kimliği reddeder", async () => {
    await signIn();
    const parentId = await createCategory(input());
    const childId = await createCategory(
      input({ nameTr: "Boru", nameEn: "Pipe", slugTr: "boru", slugEn: "pipe", parentId }),
    );

    await expect(reorderCategories(null, [childId])).rejects.toThrow(
      "Sıralama listesi bu seviyedeki kategorilerle eşleşmiyor.",
    );
  });
});

describe("slug değişikliğinde yönlendirme kaydı", () => {
  it("adres değiştiğinde iki dil için yönlendirme yazar", async () => {
    await signIn();
    const id = await createCategory(input());

    await updateCategory(id, input({ slugTr: "tesisat-urunleri", slugEn: "plumbing-products" }));

    const redirects = await prisma.redirect.findMany({ orderBy: { sourcePath: "asc" } });

    expect(redirects.map((row) => [row.sourcePath, row.destinationPath])).toEqual([
      ["/en/products/plumbing", "/en/products/plumbing-products"],
      ["/tr/urunler/tesisat", "/tr/urunler/tesisat-urunleri"],
    ]);
    expect(redirects[0]?.statusCode).toBe(301);
  });

  it("slug değişmediğinde yönlendirme oluşturmaz", async () => {
    await signIn();
    const id = await createCategory(input());

    await updateCategory(id, input({ nameTr: "Tesisat Ürünleri" }));

    expect(await prisma.redirect.count()).toBe(0);
  });

  it("eski adrese dönüldüğünde kendine dönen kayıt bırakmaz", async () => {
    await signIn();
    const id = await createCategory(input());

    await updateCategory(id, input({ slugTr: "gecici", slugEn: "temporary" }));
    await updateCategory(id, input());

    const redirects = await prisma.redirect.findMany();

    expect(redirects.every((row) => row.sourcePath !== row.destinationPath)).toBe(true);
    expect(redirects.map((row) => row.sourcePath).sort()).toEqual([
      "/en/products/temporary",
      "/tr/urunler/gecici",
    ]);
  });
});
