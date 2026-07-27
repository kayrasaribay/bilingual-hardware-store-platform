import Link from "next/link";
import { notFound } from "next/navigation";

import { BrandForm } from "@/components/admin/catalog/brand-form";
import { requireAdmin } from "@/server/auth/session";
import { getBrandDetail } from "@/server/brands/service";

export const metadata = { title: "Markayı Düzenle" };

export const dynamic = "force-dynamic";

export default async function EditBrandPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;
  const brand = await getBrandDetail(id);

  if (!brand) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link href="/admin/brands" className="text-sm text-foreground-muted underline">
        ← Markalara dön
      </Link>

      <BrandForm brand={brand} />
    </div>
  );
}
