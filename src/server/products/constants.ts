/**
 * Ürün listesi sabitleri.
 *
 * Bu değerler hem sunucu hem de istemci bileşenlerinde kullanıldığı için
 * veritabanına dokunan servis modülünden ayrı tutulur.
 */
export const PRODUCT_SORTS = ["guncel", "yeni", "eski", "ad-az", "ad-za"] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  guncel: "Son güncellenen",
  yeni: "En yeni eklenen",
  eski: "En eski eklenen",
  "ad-az": "Ada göre A-Z",
  "ad-za": "Ada göre Z-A",
};

export const PRODUCTS_PER_PAGE = 20;

/** Ürün listesindeki toplu işlemler (şartname 41.4). */
export const BULK_ACTIONS = [
  "yayinla",
  "taslak",
  "arsivle",
  "aktif",
  "pasif",
  "one-cikar",
  "one-cikarma",
] as const;

export type BulkAction = (typeof BULK_ACTIONS)[number];

export const BULK_ACTION_LABELS: Record<BulkAction, string> = {
  yayinla: "Yayınla",
  taslak: "Taslağa al",
  arsivle: "Arşivle",
  aktif: "Aktif yap",
  pasif: "Pasif yap",
  "one-cikar": "Öne çıkar",
  "one-cikarma": "Öne çıkarmayı kaldır",
};
