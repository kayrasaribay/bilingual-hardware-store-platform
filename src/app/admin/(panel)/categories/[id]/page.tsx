import Link from "next/link";
import { notFound } from "next/navigation";

import { CategoryForm } from "@/components/admin/catalog/category-form";
import { requireAdmin } from "@/server/auth/session";
import { getCategoryDetail, listParentOptions } from "@/server/categories/service";

export const metadata = { title: "Kategoriyi Düzenle" };

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;
  const category = await getCategoryDetail(id);

  if (!category) {
    notFound();
  }

  const parentOptions = await listParentOptions(id);

  return (
    <div className="space-y-6">
      <Link href="/admin/categories" className="text-sm text-foreground-muted underline">
        ← Kategorilere dön
      </Link>

      <CategoryForm category={category} parentOptions={parentOptions} />
    </div>
  );
}
