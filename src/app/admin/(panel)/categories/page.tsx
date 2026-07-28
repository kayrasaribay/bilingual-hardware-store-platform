import Link from "next/link";
import { Fragment } from "react";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { SelectField } from "@/components/admin/field";
import { OrderableList } from "@/components/admin/orderable-list";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { requireAdmin } from "@/server/auth/session";
import {
  listCategoryTree,
  listTransferTargets,
  type CategoryRow,
  type CategoryTree,
  type ParentOption,
} from "@/server/categories/service";

import { deleteCategoryAction, reorderCategoriesAction } from "./actions";

export const metadata = { title: "Kategoriler" };

export const dynamic = "force-dynamic";

/**
 * Silme engelinin gerekçesi; engel yoksa `undefined`.
 * Bağlı ürün silmeyi engellemez: ürünler başka kategoriye taşınabilir
 * (şartname 18.5).
 */
function blockedReason(row: CategoryRow): string | undefined {
  if (row.childCount > 0) {
    return `Bu kategorinin ${row.childCount} alt kategorisi var. Önce alt kategorileri silin veya taşıyın.`;
  }

  return undefined;
}

function CategoryRowCells({
  row,
  isChild,
  transferTargets,
}: {
  row: CategoryRow;
  isChild: boolean;
  transferTargets: ParentOption[];
}) {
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
            description={
              row.productCount > 0
                ? `"${row.nameTr}" kategorisi silinecek. Bu kategoriye bağlı ${row.productCount} ürün var; ürünler seçtiğiniz kategoriye taşınacak. Bu işlem geri alınamaz.`
                : `"${row.nameTr}" kategorisi kalıcı olarak silinecek. Bu işlem geri alınamaz.`
            }
            confirmLabel={row.productCount > 0 ? "Ürünleri taşı ve sil" : "Kalıcı olarak sil"}
            blockedReason={blockedReason(row)}
            fields={
              row.productCount > 0 ? (
                <SelectField
                  name="transferToCategoryId"
                  label={`${row.productCount} ürünün taşınacağı kategori`}
                  hint="Yalnızca aktif kategoriler listelenir."
                  options={[
                    { value: "", label: "— Kategori seçin —" },
                    ...transferTargets.map((target) => ({
                      value: target.id,
                      label: target.name,
                    })),
                  ]}
                />
              ) : undefined
            }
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

  // Her satırın silme diyaloğunda kullanılacak hedef kategori listesi.
  const transferTargets = new Map<string, ParentOption[]>();

  for (const { parent, children } of tree) {
    for (const row of [parent, ...children]) {
      if (row.productCount > 0 && row.childCount === 0) {
        transferTargets.set(row.id, await listTransferTargets(row.id));
      }
    }
  }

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
                  <CategoryRowCells
                    row={parent}
                    isChild={false}
                    transferTargets={transferTargets.get(parent.id) ?? []}
                  />
                  {children.map((child) => (
                    <CategoryRowCells
                      key={child.id}
                      row={child}
                      isChild
                      transferTargets={transferTargets.get(child.id) ?? []}
                    />
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tree.length > 0 ? <CategoryOrdering tree={tree} /> : null}
    </div>
  );
}

/**
 * Sıralama paneli. Her seviye ayrı listedir; ana kategoriler ile alt
 * kategoriler birbirine karışmaz (şartname 18.5).
 */
function CategoryOrdering({ tree }: { tree: CategoryTree[] }) {
  const groups = tree.filter((group) => group.children.length > 1);

  return (
    <details className="rounded-card border border-border bg-surface p-4">
      <summary className="cursor-pointer text-sm font-medium">Sıralamayı düzenle</summary>

      <div className="mt-4 space-y-6">
        {tree.length > 1 ? (
          <section className="space-y-2">
            <h2 className="text-sm font-medium">Ana kategoriler</h2>
            <OrderableList
              label="Ana kategori sıralaması"
              items={tree.map(({ parent }) => ({ id: parent.id, title: parent.nameTr }))}
              action={reorderCategoriesAction.bind(null, null)}
            />
          </section>
        ) : null}

        {groups.map(({ parent, children }) => (
          <section key={parent.id} className="space-y-2">
            <h2 className="text-sm font-medium">{parent.nameTr} alt kategorileri</h2>
            <OrderableList
              label={`${parent.nameTr} alt kategori sıralaması`}
              items={children.map((child) => ({ id: child.id, title: child.nameTr }))}
              action={reorderCategoriesAction.bind(null, parent.id)}
            />
          </section>
        ))}

        {tree.length <= 1 && groups.length === 0 ? (
          <p className="text-sm text-foreground-muted">
            Sıralanacak birden fazla kategori bulunmuyor.
          </p>
        ) : null}
      </div>
    </details>
  );
}
