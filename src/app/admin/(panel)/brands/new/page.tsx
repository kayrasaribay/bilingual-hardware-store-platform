import Link from "next/link";

import { BrandForm } from "@/components/admin/catalog/brand-form";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Yeni Marka" };

export const dynamic = "force-dynamic";

export default async function NewBrandPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <Link href="/admin/brands" className="text-sm text-foreground-muted underline">
        ← Markalara dön
      </Link>

      <BrandForm brand={null} />
    </div>
  );
}
