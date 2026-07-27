import Link from "next/link";

import { CategoryForm } from "@/components/admin/catalog/category-form";
import { requireAdmin } from "@/server/auth/session";
import { listParentOptions } from "@/server/categories/service";

export const metadata = { title: "Yeni Kategori" };

export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  await requireAdmin();

  const parentOptions = await listParentOptions();

  return (
    <div className="space-y-6">
      <Link href="/admin/categories" className="text-sm text-foreground-muted underline">
        ← Kategorilere dön
      </Link>

      <CategoryForm category={null} parentOptions={parentOptions} />
    </div>
  );
}
