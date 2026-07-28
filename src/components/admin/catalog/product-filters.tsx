import Link from "next/link";

import { SelectField, TextField } from "@/components/admin/field";
import {
  PUBLICATION_STATUSES,
  PUBLICATION_STATUS_LABELS,
  STOCK_STATUSES,
  STOCK_STATUS_LABELS,
} from "@/server/products/schemas";
import { PRODUCT_SORTS, PRODUCT_SORT_LABELS } from "@/server/products/constants";
import type { ProductFilters } from "@/server/products/service";

/**
 * Ürün filtre çubuğu (şartname 10.2, 18.3).
 *
 * Filtreler GET formuyla adres satırına yazılır; böylece sayfa yenilendiğinde
 * veya bağlantı paylaşıldığında korunur. Filtreleme veritabanında yapılır.
 */
type ProductFiltersBarProps = {
  filters: ProductFilters;
  categoryOptions: { id: string; name: string }[];
  brandOptions: { id: string; name: string }[];
};

export function ProductFiltersBar({
  filters,
  categoryOptions,
  brandOptions,
}: ProductFiltersBarProps) {
  return (
    <form
      method="get"
      aria-label="Ürün filtreleri"
      className="space-y-3 rounded-card border border-border bg-surface p-4"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <TextField
          name="arama"
          label="Arama"
          hint="Ürün adı, ürün kodu veya marka."
          defaultValue={filters.search}
        />
        <SelectField
          name="kategori"
          label="Kategori"
          defaultValue={filters.categoryId ?? ""}
          options={[
            { value: "", label: "Tüm kategoriler" },
            ...categoryOptions.map((option) => ({ value: option.id, label: option.name })),
          ]}
        />
        <SelectField
          name="marka"
          label="Marka"
          defaultValue={filters.brandId ?? ""}
          options={[
            { value: "", label: "Tüm markalar" },
            ...brandOptions.map((option) => ({ value: option.id, label: option.name })),
          ]}
        />
        <SelectField
          name="durum"
          label="Yayın durumu"
          defaultValue={filters.publicationStatus ?? ""}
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
          defaultValue={filters.stockStatus ?? ""}
          options={[
            { value: "", label: "Tüm stok durumları" },
            ...STOCK_STATUSES.map((value) => ({ value, label: STOCK_STATUS_LABELS[value] })),
          ]}
        />
        <SelectField
          name="sirala"
          label="Sıralama"
          defaultValue={filters.sort}
          options={PRODUCT_SORTS.map((value) => ({ value, label: PRODUCT_SORT_LABELS[value] }))}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          Filtrele
        </button>
        <Link href="/admin/products" className="rounded border border-border px-3 py-2 text-sm">
          Filtreleri temizle
        </Link>
      </div>
    </form>
  );
}
