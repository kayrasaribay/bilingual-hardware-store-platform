import { PageHeader } from "@/components/admin/page-header";
import { SelectField, TextField } from "@/components/admin/field";
import { requireAdmin } from "@/server/auth/session";
import { listBrands } from "@/server/brands/service";
import { listCategoryTree } from "@/server/categories/service";
import { MAX_EXPORT_ROWS } from "@/server/export/service";
import {
  PUBLICATION_STATUSES,
  PUBLICATION_STATUS_LABELS,
  STOCK_STATUSES,
  STOCK_STATUS_LABELS,
} from "@/server/products/schemas";

export const metadata = { title: "Dışa Aktarma" };

export const dynamic = "force-dynamic";

/**
 * Ürün dışa aktarma (şartname 22).
 *
 * Form GET ile indirme ucuna gider; böylece bağlantı paylaşılabilir ve filtre
 * adres satırında görünür. Filtreleme veritabanında yapılır.
 *
 * Seçili ürünlerin dışa aktarımı ürün listesindeki toplu işlemlerden yapılır;
 * bu ekran tüm ve filtrelenmiş dışa aktarmayı sağlar.
 */
export default async function ExportPage() {
  await requireAdmin();

  const [tree, brands] = await Promise.all([listCategoryTree(), listBrands()]);

  const categoryOptions = tree.flatMap(({ parent, children }) => [
    { id: parent.id, name: parent.nameTr },
    ...children.map((child) => ({ id: child.id, name: `${parent.nameTr} › ${child.nameTr}` })),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dışa Aktarma"
        description="Ürünleri CSV veya XLSX olarak indirin. Dosya, içe aktarma şablonuyla aynı sütunları taşır ve düzenlenip yeniden yüklenebilir."
      />

      <form
        method="get"
        action="/api/admin/products/export"
        aria-label="Ürün dışa aktarma"
        className="space-y-4 rounded-card border border-border bg-surface p-4 md:p-5"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SelectField
            name="bicim"
            label="Dosya biçimi"
            required
            defaultValue="xlsx"
            options={[
              { value: "xlsx", label: "XLSX (Excel)" },
              { value: "csv", label: "CSV" },
            ]}
          />

          <TextField
            name="arama"
            label="Arama"
            hint="Ürün adı, ürün kodu veya marka. Boş bırakılırsa tüm ürünler aktarılır."
          />

          <SelectField
            name="kategori"
            label="Kategori"
            defaultValue=""
            options={[
              { value: "", label: "Tüm kategoriler" },
              ...categoryOptions.map((option) => ({ value: option.id, label: option.name })),
            ]}
          />

          <SelectField
            name="marka"
            label="Marka"
            defaultValue=""
            options={[
              { value: "", label: "Tüm markalar" },
              ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
            ]}
          />

          <SelectField
            name="durum"
            label="Yayın durumu"
            defaultValue=""
            options={[
              { value: "", label: "Tüm durumlar" },
              ...PUBLICATION_STATUSES.map((value) => ({
                value,
                label: PUBLICATION_STATUS_LABELS[value],
              })),
            ]}
          />

          <SelectField
            name="stok"
            label="Stok durumu"
            defaultValue=""
            options={[
              { value: "", label: "Tüm stok durumları" },
              ...STOCK_STATUSES.map((value) => ({ value, label: STOCK_STATUS_LABELS[value] })),
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <button
            type="submit"
            className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
          >
            Dosyayı indir
          </button>
          <span className="text-sm text-foreground-muted">
            Tek dosyada en fazla {MAX_EXPORT_ROWS} ürün aktarılır.
          </span>
        </div>
      </form>
    </div>
  );
}
