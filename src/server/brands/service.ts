import type { Locale } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";
import { RuleError } from "@/server/rule-error";

import type { BrandInput } from "./schemas";

/**
 * Marka servisi (şartname 13.3, 18.6).
 *
 * Bağlı ürünü olan marka silinmez; yönetici yerine pasife alma önerilir.
 */

export type BrandRow = {
  id: string;
  name: string;
  slug: string;
  websiteUrl: string | null;
  logoMediaId: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
};

export type BrandDetail = BrandInput & { id: string };

export async function listBrands(): Promise<BrandRow[]> {
  const brands = await prisma.brand.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      websiteUrl: true,
      logoMediaId: true,
      isActive: true,
      sortOrder: true,
      _count: { select: { products: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return brands.map(({ _count, ...brand }) => ({ ...brand, productCount: _count.products }));
}

export async function getBrandDetail(id: string): Promise<BrandDetail | null> {
  const brand = await prisma.brand.findUnique({ where: { id }, include: { translations: true } });

  if (!brand) {
    return null;
  }

  const description = (locale: Locale) =>
    brand.translations.find((item) => item.locale === locale)?.description ?? "";

  return {
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    websiteUrl: brand.websiteUrl,
    logoMediaId: brand.logoMediaId,
    isActive: brand.isActive,
    sortOrder: brand.sortOrder,
    descriptionTr: description("TR"),
    descriptionEn: description("EN"),
  };
}

export async function createBrand(input: BrandInput): Promise<string> {
  await requireAdmin();
  await assertSlugAvailable(input.slug, null);

  const brand = await prisma.brand.create({
    data: {
      name: input.name,
      slug: input.slug,
      websiteUrl: input.websiteUrl,
      logoMediaId: input.logoMediaId,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
      translations: {
        create: [
          { locale: "TR", description: input.descriptionTr },
          { locale: "EN", description: input.descriptionEn },
        ],
      },
    },
    select: { id: true },
  });

  await recordAudit({
    action: "brand.create",
    entityType: "Brand",
    entityId: brand.id,
    entityLabel: input.name,
    after: { name: input.name, slug: input.slug, isActive: input.isActive },
  });

  return brand.id;
}

export async function updateBrand(id: string, input: BrandInput): Promise<void> {
  await requireAdmin();

  const existing = await prisma.brand.findUnique({ where: { id }, select: { id: true } });

  if (!existing) {
    throw new RuleError("Marka bulunamadı.");
  }

  await assertSlugAvailable(input.slug, id);

  await prisma.$transaction(async (tx) => {
    await tx.brand.update({
      where: { id },
      data: {
        name: input.name,
        slug: input.slug,
        websiteUrl: input.websiteUrl,
        logoMediaId: input.logoMediaId,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
    });

    const descriptions = { TR: input.descriptionTr, EN: input.descriptionEn } as const;

    for (const locale of ["TR", "EN"] as const) {
      await tx.brandTranslation.upsert({
        where: { brandId_locale: { brandId: id, locale } },
        create: { brandId: id, locale, description: descriptions[locale] },
        update: { description: descriptions[locale] },
      });
    }
  });

  await recordAudit({
    action: "brand.update",
    entityType: "Brand",
    entityId: id,
    entityLabel: input.name,
    after: { name: input.name, slug: input.slug, isActive: input.isActive },
  });
}

export async function deleteBrand(id: string): Promise<void> {
  await requireAdmin();

  const brand = await prisma.brand.findUnique({
    where: { id },
    select: { _count: { select: { products: true } } },
  });

  if (!brand) {
    throw new RuleError("Marka bulunamadı.");
  }

  if (brand._count.products > 0) {
    throw new RuleError(
      `Bu markaya bağlı ${brand._count.products} ürün var. ` +
        "Marka silinemez; bunun yerine pasife alabilirsiniz.",
    );
  }

  await prisma.brand.delete({ where: { id } });

  await recordAudit({ action: "brand.delete", entityType: "Brand", entityId: id });
}

/**
 * Marka sırasını kaydeder (şartname 13.3).
 * Liste tüm markaları içermelidir; eksik veya yabancı kimlikte değişiklik
 * yapılmaz.
 */
export async function reorderBrands(orderedIds: string[]): Promise<void> {
  await requireAdmin();

  const brands = await prisma.brand.findMany({ select: { id: true } });
  const expected = new Set(brands.map((brand) => brand.id));

  if (orderedIds.length !== expected.size || orderedIds.some((id) => !expected.has(id))) {
    throw new RuleError("Sıralama listesi mevcut markalarla eşleşmiyor.");
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.brand.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );

  await recordAudit({
    action: "brand.reorder",
    entityType: "Brand",
    after: { adet: orderedIds.length },
  });
}

async function assertSlugAvailable(slug: string, id: string | null): Promise<void> {
  const owner = await prisma.brand.findUnique({ where: { slug }, select: { id: true } });

  if (owner && owner.id !== id) {
    throw new RuleError("Bu slug başka bir markada kullanılıyor.", "slug");
  }
}
