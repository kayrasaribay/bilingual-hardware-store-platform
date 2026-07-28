import Link from "next/link";

import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBanner } from "@/components/admin/status-banner";
import { ProductFiltersBar } from "@/components/admin/catalog/product-filters";
import { ProductTable } from "@/components/admin/catalog/product-table";
import { requireAdmin } from "@/server/auth/session";
import { listBrands } from "@/server/brands/service";
import { listCategoryTree } from "@/server/categories/service";
import { PUBLICATION_STATUSES, STOCK_STATUSES } from "@/server/products/schemas";
import {
  listProducts,
  PRODUCT_SORTS,
  type ProductFilters,
  type ProductSort,
} from "@/server/products/service";

export const metadata = { title: "Ürünler" };

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function single(params: SearchParams, key: string): string {
  const value = params[key];

  return typeof value === "string" ? value.trim() : "";
}

/** Adres satırındaki değerler yalnızca bilinen seçeneklerle eşleşirse kabul edilir. */
function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function readFilters(params: SearchParams): ProductFilters {
  const page = Number.parseInt(single(params, "sayfa"), 10);

  return {
    search: single(params, "arama"),
    categoryId: single(params, "kategori") === "" ? null : single(params, "kategori"),
    brandId: single(params, "marka") === "" ? null : single(params, "marka"),
    publicationStatus: oneOf(single(params, "durum"), PUBLICATION_STATUSES),
    stockStatus: oneOf(single(params, "stok"), STOCK_STATUSES),
    sort: oneOf<ProductSort>(single(params, "sirala"), PRODUCT_SORTS) ?? "guncel",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Sayfalama bağlantıları mevcut filtreleri korur. */
function buildHref(params: SearchParams, page: number): string {
  const query = new URLSearchParams();

  for (const key of ["arama", "kategori", "marka", "durum", "stok", "sirala"]) {
    const value = single(params, key);

    if (value !== "") {
      query.set(key, value);
    }
  }

  if (page > 1) {
    query.set("sayfa", String(page));
  }

  const search = query.toString();

  return search === "" ? "/admin/products" : `/admin/products?${search}`;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const filters = readFilters(params);

  const [result, tree, brands] = await Promise.all([
    listProducts(filters),
    listCategoryTree(),
    listBrands(),
  ]);

  // Kategori seçenekleri iki seviyeyi de içerir; alt kategoriler üst adıyla
  // birlikte gösterilir.
  const categoryOptions = tree.flatMap(({ parent, children }) => [
    { id: parent.id, name: parent.nameTr },
    ...children.map((child) => ({ id: child.id, name: `${parent.nameTr} › ${child.nameTr}` })),
  ]);

  const brandOptions = brands.map((brand) => ({ id: brand.id, name: brand.name }));
  const isFiltered =
    filters.search !== "" ||
    filters.categoryId !== null ||
    filters.brandId !== null ||
    filters.publicationStatus !== null ||
    filters.stockStatus !== null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ürünler"
        description="Ürünler taslak olarak kaydedilip zorunlu alanlar tamamlandığında yayına alınır."
        actionLabel="Yeni ürün"
        actionHref="/admin/products/new"
      />

      <StatusBanner
        status={single(params, "sonuc")}
        messages={{
          kaydedildi: "Ürün kaydedildi.",
          arsivlendi: "Ürün arşivlendi.",
          silindi: "Ürün silindi.",
        }}
      />

      <ProductFiltersBar
        filters={filters}
        categoryOptions={categoryOptions}
        brandOptions={brandOptions}
      />

      {result.total === 0 ? (
        isFiltered ? (
          <div className="rounded-card border border-dashed border-border p-8 text-center">
            <p className="text-sm text-foreground-muted">Bu filtrelerle eşleşen ürün bulunamadı.</p>
            <Link
              href="/admin/products"
              className="mt-3 inline-block rounded border border-border px-4 py-2 text-sm"
            >
              Filtreleri temizle
            </Link>
          </div>
        ) : (
          <EmptyState
            message="Henüz ürün eklenmemiş."
            actionLabel="İlk ürünü ekle"
            actionHref="/admin/products/new"
          />
        )
      ) : (
        <>
          <ProductTable items={result.items} />
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            label="Sayfalama"
            summary={`Toplam ${result.total} kayıt · Sayfa ${result.page} / ${result.pageCount}`}
            previousLabel="Önceki"
            nextLabel="Sonraki"
            hrefFor={(page) => buildHref(params, page)}
          />
        </>
      )}
    </div>
  );
}
