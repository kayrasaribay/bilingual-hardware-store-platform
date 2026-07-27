import Link from "next/link";
import { Fragment } from "react";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { requireAdmin } from "@/server/auth/session";
import { listCategoryTree, type CategoryRow } from "@/server/categories/service";

import { deleteCategoryAction } from "./actions";

export const metadata = { title: "Kategoriler" };

export const dynamic = "force-dynamic";

/** Silme engelinin gerekçesi; engel yoksa `undefined`. */
function blockedReason(row: CategoryRow): string | undefined {
  if (row.childCount > 0) {
    return `Bu kategorinin ${row.childCount} alt kategorisi var. Önce alt kategorileri silin veya taşıyın.`;
  }

  if (row.productCount > 0) {
    return `Bu kategoriye bağlı ${row.productCount} ürün var. Ürünler taşınmadan kategori silinemez.`;
  }

  return undefined;
}

function CategoryRowCells({ row, isChild }: { row: CategoryRow; isChild: boolean }) {
  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2">
        <span className={isChild ? "pl-4 text-foreground-muted" : "font-medium"}>
          {isChild ? "↳ " : ""}
          {row.nameTr}
        </span>
        <span className="block text-xs text-foreground-muted">{row.nameEn}</span>
      </td>
      <td className="px-3 py-2 text-sm text-foreground-muted">
        <span className="block">{row.slugTr}</span>
        <span className="block">{row.slugEn}</span>
      </td>
      <td className="px-3 py-2 text-sm">{row.isActive ? "Aktif" : "Pasif"}</td>
      <td className="px-3 py-2 text-sm">{row.showOnHome ? "Evet" : "Hayır"}</td>
      <td className="px-3 py-2 text-sm">{row.sortOrder}</td>
      <td className="px-3 py-2 text-sm">{row.productCount}</td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/categories/${row.id}`}
            className="rounded border border-border px-3 py-1.5 text-sm"
          >
            Düzenle
          </Link>
          <ConfirmDialog
            triggerLabel="Sil"
            title="Kategoriyi sil"
            description={`"${row.nameTr}" kategorisi kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
            confirmLabel="Kalıcı olarak sil"
            blockedReason={blockedReason(row)}
            action={deleteCategoryAction.bind(null, row.id)}
          />
        </div>
      </td>
    </tr>
  );
}

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string }>;
}) {
  await requireAdmin();

  const [tree, { durum }] = await Promise.all([listCategoryTree(), searchParams]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kategoriler"
        description="Katalog en fazla iki seviyelidir: ana kategori ve alt kategori."
        actionLabel="Yeni kategori"
        actionHref="/admin/categories/new"
      />

      <StatusBanner
        status={durum}
        messages={{ kaydedildi: "Kategori kaydedildi.", silindi: "Kategori silindi." }}
      />

      {tree.length === 0 ? (
        <EmptyState
          message="Henüz kategori eklenmemiş."
          actionLabel="İlk kategoriyi ekle"
          actionHref="/admin/categories/new"
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[46rem] text-left">
            <thead className="bg-surface-muted text-sm">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ad
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Slug
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Durum
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Ana sayfa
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
              {tree.map(({ parent, children }) => (
                <Fragment key={parent.id}>
                  <CategoryRowCells row={parent} isChild={false} />
                  {children.map((child) => (
                    <CategoryRowCells key={child.id} row={child} isChild />
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
