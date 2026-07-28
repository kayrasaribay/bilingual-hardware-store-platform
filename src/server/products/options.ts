import { listBrands } from "@/server/brands/service";
import { listCategoryTree } from "@/server/categories/service";

/**
 * Ürün formunda seçilebilecek kategori ve markalar.
 * Yalnızca aktif kayıtlar listelenir (şartname 30.2); alt kategoriler üst
 * kategori adıyla birlikte gösterilir.
 */
export type CatalogOptions = {
  categoryOptions: { id: string; name: string }[];
  brandOptions: { id: string; name: string }[];
};

export async function loadCatalogOptions(): Promise<CatalogOptions> {
  const [tree, brands] = await Promise.all([listCategoryTree(), listBrands()]);

  const categoryOptions = tree.flatMap(({ parent, children }) => [
    ...(parent.isActive ? [{ id: parent.id, name: parent.nameTr }] : []),
    ...children
      .filter((child) => child.isActive)
      .map((child) => ({ id: child.id, name: `${parent.nameTr} › ${child.nameTr}` })),
  ]);

  return {
    categoryOptions,
    brandOptions: brands
      .filter((brand) => brand.isActive)
      .map((brand) => ({ id: brand.id, name: brand.name })),
  };
}
