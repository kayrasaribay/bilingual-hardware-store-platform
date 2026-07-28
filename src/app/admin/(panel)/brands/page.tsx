import Link from "next/link";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { OrderableList } from "@/components/admin/orderable-list";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { requireAdmin } from "@/server/auth/session";
import { listBrands } from "@/server/brands/service";

import { deleteBrandAction, reorderBrandsAction } from "./actions";

export const metadata = { title: "Markalar" };

export const dynamic = "force-dynamic";

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string }>;
}) {
  await requireAdmin();

  const [brands, { durum }] = await Promise.all([listBrands(), searchParams]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Markalar"
        description="Bağlı ürünü olan marka silinemez; bunun yerine pasife alınabilir."
        actionLabel="Yeni marka"
        actionHref="/admin/brands/new"
      />

      <StatusBanner
        status={durum}
        messages={{ kaydedildi: "Marka kaydedildi.", silindi: "Marka silindi." }}
      />

      {brands.length === 0 ? (
        <EmptyState
          message="Henüz marka eklenmemiş."
          actionLabel="İlk markayı ekle"
          actionHref="/admin/brands/new"
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[42rem] text-left">
            <thead className="bg-surface-muted text-sm">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Logo
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ad
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Web sitesi
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Durum
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Sıra
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ürün
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  İşlemler
                </th>
              </tr>
            </thead>
            <tbody>
              {brands.map((brand) => (
                <tr key={brand.id} className="border-t border-border align-top">
                  <td className="px-3 py-2">
                    {brand.logoMediaId ? (
                      // Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/media/${brand.logoMediaId}`}
                        alt={`${brand.name} logosu`}
                        className="h-8 w-8 rounded border border-border object-contain"
                      />
                    ) : (
                      <span className="text-xs text-foreground-muted">Yok</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-medium">{brand.name}</span>
                    <span className="block text-xs text-foreground-muted">{brand.slug}</span>
                  </td>
                  <td className="px-3 py-2 text-sm">
                    {brand.websiteUrl ? (
                      <a
                        href={brand.websiteUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="underline"
                      >
                        Bağlantı
                      </a>
                    ) : (
                      <span className="text-foreground-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-sm">{brand.isActive ? "Aktif" : "Pasif"}</td>
                  <td className="px-3 py-2 text-sm">{brand.sortOrder}</td>
                  <td className="px-3 py-2 text-sm">{brand.productCount}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/brands/${brand.id}`}
                        className="rounded border border-border px-3 py-1.5 text-sm"
                      >
                        Düzenle
                      </Link>
                      <ConfirmDialog
                        triggerLabel="Sil"
                        title="Markayı sil"
                        description={`"${brand.name}" markası kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
                        confirmLabel="Kalıcı olarak sil"
                        blockedReason={
                          brand.productCount > 0
                            ? `Bu markaya bağlı ${brand.productCount} ürün var. Marka silinemez; bunun yerine düzenleme ekranından pasife alabilirsiniz.`
                            : undefined
                        }
                        action={deleteBrandAction.bind(null, brand.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {brands.length > 1 ? (
        <details className="rounded-card border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">Sıralamayı düzenle</summary>

          <div className="mt-4">
            <OrderableList
              label="Marka sıralaması"
              items={brands.map((brand) => ({ id: brand.id, title: brand.name }))}
              action={reorderBrandsAction}
            />
          </div>
        </details>
      ) : null}
    </div>
  );
}
