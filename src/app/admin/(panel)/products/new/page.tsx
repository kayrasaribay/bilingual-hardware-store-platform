import Link from "next/link";

import { ProductForm } from "@/components/admin/catalog/product-form";
import { requireAdmin } from "@/server/auth/session";
import { loadCatalogOptions } from "@/server/products/options";

export const metadata = { title: "Yeni Ürün" };

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdmin();

  const { categoryOptions, brandOptions } = await loadCatalogOptions();

  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-foreground-muted underline">
        ← Ürünlere dön
      </Link>

      <ProductForm product={null} categoryOptions={categoryOptions} brandOptions={brandOptions} />
    </div>
  );
}
