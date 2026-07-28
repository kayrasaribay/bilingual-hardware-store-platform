import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/catalog/product-form";
import { StatusBanner } from "@/components/admin/status-banner";
import { requireAdmin } from "@/server/auth/session";
import { publishBlockers } from "@/server/products/schemas";
import { loadCatalogOptions } from "@/server/products/options";
import { getProductDetail } from "@/server/products/service";

export const metadata = { title: "Ürünü Düzenle" };

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sonuc?: string }>;
}) {
  await requireAdmin();

  const [{ id }, { sonuc }] = await Promise.all([params, searchParams]);
  const product = await getProductDetail(id);

  if (!product) {
    notFound();
  }

  const { categoryOptions, brandOptions } = await loadCatalogOptions();
  const blockers = publishBlockers(product);

  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-foreground-muted underline">
        ← Ürünlere dön
      </Link>

      <StatusBanner status={sonuc} messages={{ cogaltildi: "Ürün çoğaltıldı." }} />

      {product.images.length === 0 ? (
        <p
          role="status"
          className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          Bu ürünün görseli yok. Sitede varsayılan ürün görseli kullanılacak.
        </p>
      ) : null}

      {blockers.length > 0 && product.publicationStatus !== "PUBLISHED" ? (
        <p
          role="status"
          className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          Yayına almak için eksik alanlar: {blockers.join(", ")}.
        </p>
      ) : null}

      <ProductForm
        product={product}
        categoryOptions={categoryOptions}
        brandOptions={brandOptions}
      />
    </div>
  );
}
