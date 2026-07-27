import type { Locale } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { requireAdmin } from "@/server/auth/session";
import { RuleError } from "@/server/rule-error";

import type { CategoryInput } from "./schemas";

/**
 * Kategori servisi (şartname 10.1, 18.5).
 *
 * Katalog en fazla iki seviyelidir. Hiyerarşi ve slug kuralları burada tek
 * yerde uygulanır; sunucu eylemleri yalnızca şemadan geçmiş girdiyi iletir.
 */

export type CategoryRow = {
  id: string;
  parentId: string | null;
  nameTr: string;
  nameEn: string;
  slugTr: string;
  slugEn: string;
  isActive: boolean;
  showOnHome: boolean;
  sortOrder: number;
  childCount: number;
  productCount: number;
};

/** Listede ana kategori ve altındakiler birlikte gösterilir. */
export type CategoryTree = {
  parent: CategoryRow;
  children: CategoryRow[];
};

export type CategoryDetail = CategoryInput & { id: string };

/** Ana kategori seçim kutusunun seçenekleri. */
export type ParentOption = { id: string; name: string };

const listSelect = {
  id: true,
  parentId: true,
  isActive: true,
  showOnHome: true,
  sortOrder: true,
  translations: { select: { locale: true, name: true, slug: true } },
  _count: { select: { children: true, products: true } },
} as const;

export async function listCategoryTree(): Promise<CategoryTree[]> {
  const categories = await prisma.category.findMany({
    select: listSelect,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const rows = categories.map(toRow);
  const parents = rows.filter((row) => row.parentId === null);

  return parents.map((parent) => ({
    parent,
    children: rows.filter((row) => row.parentId === parent.id),
  }));
}

/** Düzenleme formunu doldurmak için tek kategori. */
export async function getCategoryDetail(id: string): Promise<CategoryDetail | null> {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { translations: true },
  });

  if (!category) {
    return null;
  }

  const tr = category.translations.find((item) => item.locale === "TR");
  const en = category.translations.find((item) => item.locale === "EN");

  return {
    id: category.id,
    parentId: category.parentId,
    imageMediaId: category.imageMediaId,
    isActive: category.isActive,
    showOnHome: category.showOnHome,
    sortOrder: category.sortOrder,
    nameTr: tr?.name ?? "",
    nameEn: en?.name ?? "",
    slugTr: tr?.slug ?? "",
    slugEn: en?.slug ?? "",
    shortDescriptionTr: tr?.shortDescription ?? "",
    shortDescriptionEn: en?.shortDescription ?? "",
    seoTitleTr: tr?.seoTitle ?? "",
    seoTitleEn: en?.seoTitle ?? "",
    seoDescriptionTr: tr?.seoDescription ?? "",
    seoDescriptionEn: en?.seoDescription ?? "",
  };
}

/**
 * Ana kategori olarak seçilebilecek kayıtlar: yalnızca üst seviye kategoriler,
 * düzenlenen kaydın kendisi hariç.
 */
export async function listParentOptions(excludeId?: string): Promise<ParentOption[]> {
  const categories = await prisma.category.findMany({
    where: { parentId: null, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true, translations: { select: { locale: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.translations.find((item) => item.locale === "TR")?.name ?? "(adsız)",
  }));
}

export async function createCategory(input: CategoryInput): Promise<string> {
  await requireAdmin();
  await assertParentAllowed(null, input.parentId);
  await assertSlugsAvailable(input, null);

  const category = await prisma.category.create({
    data: {
      parentId: input.parentId,
      imageMediaId: input.imageMediaId,
      isActive: input.isActive,
      showOnHome: input.showOnHome,
      sortOrder: input.sortOrder,
      translations: { create: [translationData("TR", input), translationData("EN", input)] },
    },
    select: { id: true },
  });

  return category.id;
}

export async function updateCategory(id: string, input: CategoryInput): Promise<void> {
  await requireAdmin();

  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });

  if (!existing) {
    throw new RuleError("Kategori bulunamadı.");
  }

  await assertParentAllowed(id, input.parentId);
  await assertSlugsAvailable(input, id);

  await prisma.$transaction(async (tx) => {
    await tx.category.update({
      where: { id },
      data: {
        parentId: input.parentId,
        imageMediaId: input.imageMediaId,
        isActive: input.isActive,
        showOnHome: input.showOnHome,
        sortOrder: input.sortOrder,
      },
    });

    for (const locale of ["TR", "EN"] as const) {
      await tx.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: id, locale } },
        create: { categoryId: id, ...translationData(locale, input) },
        update: translationData(locale, input),
      });
    }
  });
}

/**
 * Kategoriyi siler. Alt kategorisi veya bağlı ürünü olan kategori silinmez
 * (şartname 18.5, 41.3); yönetici önce bağlı kayıtları taşımalıdır.
 */
export async function deleteCategory(id: string): Promise<void> {
  await requireAdmin();

  const category = await prisma.category.findUnique({
    where: { id },
    select: { _count: { select: { children: true, products: true } } },
  });

  if (!category) {
    throw new RuleError("Kategori bulunamadı.");
  }

  if (category._count.children > 0) {
    throw new RuleError(
      `Bu kategorinin ${category._count.children} alt kategorisi var. ` +
        "Önce alt kategorileri silin veya başka bir kategoriye taşıyın.",
    );
  }

  if (category._count.products > 0) {
    throw new RuleError(
      `Bu kategoriye bağlı ${category._count.products} ürün var. ` +
        "Ürünleri başka bir kategoriye taşımadan kategori silinemez.",
    );
  }

  await prisma.category.delete({ where: { id } });
}

function translationData(locale: Locale, input: CategoryInput) {
  const isTr = locale === "TR";

  return {
    locale,
    name: isTr ? input.nameTr : input.nameEn,
    slug: isTr ? input.slugTr : input.slugEn,
    shortDescription: isTr ? input.shortDescriptionTr : input.shortDescriptionEn,
    seoTitle: isTr ? input.seoTitleTr : input.seoTitleEn,
    seoDescription: isTr ? input.seoDescriptionTr : input.seoDescriptionEn,
  };
}

/** İki seviye sınırı ve kendi altına taşıma yasağı (şartname 18.5). */
async function assertParentAllowed(id: string | null, parentId: string | null): Promise<void> {
  if (parentId === null) {
    return;
  }

  if (id !== null && parentId === id) {
    throw new RuleError("Bir kategori kendi altına taşınamaz.", "parentId");
  }

  const parent = await prisma.category.findUnique({
    where: { id: parentId },
    select: { parentId: true },
  });

  if (!parent) {
    throw new RuleError("Seçilen ana kategori bulunamadı.", "parentId");
  }

  if (parent.parentId !== null) {
    throw new RuleError("En fazla iki seviye kategori oluşturulabilir.", "parentId");
  }

  if (id !== null) {
    const childCount = await prisma.category.count({ where: { parentId: id } });

    if (childCount > 0) {
      throw new RuleError(
        "Alt kategorisi olan bir kategori başka bir kategorinin altına taşınamaz.",
        "parentId",
      );
    }
  }
}

/** Slug değerleri aynı dil içinde benzersizdir (şartname 18.5). */
async function assertSlugsAvailable(input: CategoryInput, id: string | null): Promise<void> {
  const pairs = [
    { locale: "TR" as const, slug: input.slugTr, field: "slugTr" },
    { locale: "EN" as const, slug: input.slugEn, field: "slugEn" },
  ];

  for (const pair of pairs) {
    const owner = await prisma.categoryTranslation.findUnique({
      where: { locale_slug: { locale: pair.locale, slug: pair.slug } },
      select: { categoryId: true },
    });

    if (owner && owner.categoryId !== id) {
      throw new RuleError("Bu slug başka bir kategoride kullanılıyor.", pair.field);
    }
  }
}

function toRow(category: {
  id: string;
  parentId: string | null;
  isActive: boolean;
  showOnHome: boolean;
  sortOrder: number;
  translations: { locale: Locale; name: string; slug: string }[];
  _count: { children: number; products: number };
}): CategoryRow {
  const tr = category.translations.find((item) => item.locale === "TR");
  const en = category.translations.find((item) => item.locale === "EN");

  return {
    id: category.id,
    parentId: category.parentId,
    nameTr: tr?.name ?? "",
    nameEn: en?.name ?? "",
    slugTr: tr?.slug ?? "",
    slugEn: en?.slug ?? "",
    isActive: category.isActive,
    showOnHome: category.showOnHome,
    sortOrder: category.sortOrder,
    childCount: category._count.children,
    productCount: category._count.products,
  };
}
