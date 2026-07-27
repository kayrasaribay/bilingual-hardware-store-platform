/**
 * Yönetim paneli menüsü (şartname 43).
 *
 * Menü yapısı şartnamedeki sırayı korur. Henüz sayfası yazılmamış maddeler
 * `available: false` ile pasif gösterilir; çalışmayan bağlantı bırakılmaz
 * (şartname 48.18).
 */
export type NavItem = {
  label: string;
  href: string;
  available: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Gösterge Paneli", href: "/admin", available: true },
  { label: "Ürünler", href: "/admin/products", available: false },
  { label: "Kategoriler", href: "/admin/categories", available: false },
  { label: "Markalar", href: "/admin/brands", available: false },
  { label: "Talepler", href: "/admin/requests", available: false },
  { label: "İçe Aktarma", href: "/admin/import", available: false },
  { label: "Dışa Aktarma", href: "/admin/export", available: false },
  { label: "Medya", href: "/admin/media", available: false },
  { label: "Site Ayarları", href: "/admin/settings", available: true },
  { label: "Yönetici Kullanıcıları", href: "/admin/users", available: false },
  { label: "İşlem Kayıtları", href: "/admin/audit-logs", available: false },
  { label: "Profilim", href: "/admin/profile", available: false },
];

/** Gösterge paneli kök yoldur; alt sayfalarda etkin sayılmaz. */
const DASHBOARD_HREF = "/admin";

/** Verilen yol için menüde hangi maddenin etkin olduğunu bulur. */
export function findActiveHref(pathname: string): string | null {
  const exact = NAV_ITEMS.find((item) => item.available && item.href === pathname);

  if (exact) {
    return exact.href;
  }

  // Alt sayfalarda üst madde etkin kalır; kök yol bunun dışındadır, aksi halde
  // gösterge paneli her admin sayfasında etkin görünürdü.
  const prefixed = NAV_ITEMS.filter(
    (item) =>
      item.available && item.href !== DASHBOARD_HREF && pathname.startsWith(`${item.href}/`),
  ).sort((a, b) => b.href.length - a.href.length);

  return prefixed[0]?.href ?? null;
}
