import Link from "next/link";

import { SelectField, TextField } from "@/components/admin/field";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { LocaleCode } from "@/lib/i18n/locales";
import { catalogPath } from "@/lib/routes";
import { STOCK_STATUSES } from "@/server/products/schemas";
import type { CatalogQuery, PublicBrand, PublicCategory } from "@/server/public/catalog";

/**
 * Katalog filtre çubuğu (şartname 10.2).
 *
 * GET formudur; seçimler adres satırına yazılır ve sayfa yenilendiğinde
 * korunur (şartname 10.6).
 */
type CatalogFiltersProps = {
  locale: LocaleCode;
  dictionary: Dictionary;
  query: CatalogQuery;
  categories: PublicCategory[];
  brands: PublicBrand[];
};

export function CatalogFilters({
  locale,
  dictionary,
  query,
  categories,
  brands,
}: CatalogFiltersProps) {
  const selectedCategory = categories.find((category) => category.slug === query.categorySlug);

  return (
    <form
      method="get"
      action={catalogPath(locale)}
      aria-label={dictionary.catalog.title}
      className="space-y-3 rounded-card border border-border bg-surface p-4"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <TextField
          name="arama"
          label={dictionary.catalog.search}
          hint={dictionary.catalog.searchHint}
          defaultValue={query.search}
        />

        <SelectField
          name="kategori"
          label={dictionary.catalog.category}
          defaultValue={query.categorySlug ?? ""}
          options={[
            { value: "", label: dictionary.catalog.allCategories },
            ...categories.map((category) => ({ value: category.slug, label: category.name })),
          ]}
        />

        <SelectField
          name="alt-kategori"
          label={dictionary.catalog.subcategory}
          defaultValue={query.subcategorySlug ?? ""}
          options={[
            { value: "", label: dictionary.catalog.allSubcategories },
            ...(selectedCategory?.children ?? []).map((child) => ({
              value: child.slug,
              label: child.name,
            })),
          ]}
        />

        <SelectField
          name="marka"
          label={dictionary.catalog.brand}
          defaultValue={query.brandSlug ?? ""}
          options={[
            { value: "", label: dictionary.catalog.allBrands },
            ...brands.map((brand) => ({ value: brand.slug, label: brand.name })),
          ]}
        />

        <SelectField
          name="stok"
          label={dictionary.catalog.stock}
          defaultValue={query.stockStatus ?? ""}
          options={[
            { value: "", label: dictionary.catalog.allStock },
            ...STOCK_STATUSES.map((value) => ({ value, label: dictionary.stock[value] })),
          ]}
        />

        <SelectField
          name="sirala"
          label={dictionary.catalog.sort}
          defaultValue={query.sort}
          options={[
            { value: "varsayilan", label: dictionary.sort.default },
            { value: "ad-az", label: dictionary.sort.nameAsc },
            { value: "ad-za", label: dictionary.sort.nameDesc },
            { value: "yeni", label: dictionary.sort.newest },
            { value: "one-cikan", label: dictionary.sort.featured },
          ]}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          {dictionary.actions.filter}
        </button>
        <Link href={catalogPath(locale)} className="rounded border border-border px-3 py-2 text-sm">
          {dictionary.actions.clearFilters}
        </Link>
      </div>
    </form>
  );
}
