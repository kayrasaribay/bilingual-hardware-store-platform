import { describe, expect, it } from "vitest";

import { findActiveHref, NAV_ITEMS } from "@/components/admin/nav-items";

describe("yönetim menüsü", () => {
  it("şartname 43'teki tüm maddeleri içerir", () => {
    // Çıkış ayrı bir buton olduğu için menü listesinde 12 madde bulunur.
    expect(NAV_ITEMS).toHaveLength(12);
    expect(NAV_ITEMS[0]?.label).toBe("Gösterge Paneli");
    expect(NAV_ITEMS.map((item) => item.label)).toContain("Site Ayarları");
  });

  it("yalnızca sayfası hazır olan maddeler bağlantılıdır", () => {
    const available = NAV_ITEMS.filter((item) => item.available).map((item) => item.href);

    expect(available).toEqual([
      "/admin",
      "/admin/products",
      "/admin/categories",
      "/admin/brands",
      "/admin/requests",
      "/admin/import",
      "/admin/export",
      "/admin/settings",
      "/admin/audit-logs",
    ]);
  });

  it("talep detay sayfasında talepler maddesi etkin kalır", () => {
    expect(findActiveHref("/admin/requests/abc")).toBe("/admin/requests");
  });

  it("gösterge panelinde kendi maddesini etkin gösterir", () => {
    expect(findActiveHref("/admin")).toBe("/admin");
  });

  it("ayarlar sayfasında en uzun eşleşmeyi seçer", () => {
    expect(findActiveHref("/admin/settings")).toBe("/admin/settings");
  });

  it("alt yollarda üst maddeyi etkin sayar", () => {
    expect(findActiveHref("/admin/settings/detay")).toBe("/admin/settings");
  });

  it("içe aktarma detayında üst madde etkin kalır", () => {
    expect(findActiveHref("/admin/import/abc")).toBe("/admin/import");
  });

  it("hazır olmayan bölümde hiçbir madde etkin olmaz", () => {
    expect(findActiveHref("/admin/media")).toBeNull();
  });

  it("kategori alt sayfalarında kategoriler maddesini etkin sayar", () => {
    expect(findActiveHref("/admin/categories/new")).toBe("/admin/categories");
    expect(findActiveHref("/admin/brands/abc-123")).toBe("/admin/brands");
    expect(findActiveHref("/admin/products/new")).toBe("/admin/products");
  });
});
