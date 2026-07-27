"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { findActiveHref, NAV_ITEMS } from "./nav-items";

/**
 * Yönetim paneli kabuğu.
 *
 * Yapı 21st.dev "Modern sideBar" bileşeninden uyarlanmıştır: mobilde çekmece
 * + karartma katmanı, masaüstünde sabit sütun, etkin madde vurgusu ve alt
 * kısımda yönetici bilgisi ile çıkış. Uyarlamada ikon kütüphanesi ve animasyon
 * paketi kullanılmamış, renkler tema değişkenlerinden alınmıştır.
 */
type AdminShellProps = {
  adminName: string;
  logoutButton: React.ReactNode;
  children: React.ReactNode;
};

export function AdminShell({ adminName, logoutButton, children }: AdminShellProps) {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const navId = useId();

  // Çekmece açıkken Esc ile kapatılabilir.
  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  return (
    <div className="min-h-screen md:flex">
      {/* Mobil üst çubuk */}
      <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3 md:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={isDrawerOpen}
          aria-controls={navId}
          className="rounded border border-border px-3 py-2 text-sm"
        >
          Menü
        </button>
        <span className="text-sm font-medium">Yönetim Paneli</span>
      </div>

      {/* Mobil karartma katmanı */}
      {isDrawerOpen ? (
        <button
          type="button"
          aria-label="Menüyü kapat"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      ) : null}

      {/* Yan menü */}
      <aside
        id={navId}
        // Kapalıyken yalnızca ekran dışına kaydırmak yetmez: mobilde menü
        // klavye ile hâlâ gezilebilir olurdu. Bu yüzden görünürlük de kapatılır.
        className={`fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface transition-transform duration-200 md:static md:z-auto md:w-64 md:max-w-none md:translate-x-0 md:visible ${
          isDrawerOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold">Yönetim Paneli</span>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded border border-border px-2 py-1 text-sm md:hidden"
          >
            Kapat
          </button>
        </div>

        <nav aria-label="Yönetim menüsü" className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                {item.available ? (
                  <Link
                    href={item.href}
                    // Mobilde sayfaya geçildiğinde çekmece kapanır.
                    onClick={() => setDrawerOpen(false)}
                    aria-current={activeHref === item.href ? "page" : undefined}
                    className={`block rounded px-3 py-2 text-sm ${
                      activeHref === item.href
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    title="Bu bölüm sonraki aşamada eklenecek"
                    className="block cursor-not-allowed rounded px-3 py-2 text-sm text-foreground-muted opacity-60"
                  >
                    {item.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-border p-3">
          <p className="mb-2 truncate px-1 text-sm" title={adminName}>
            {adminName}
          </p>
          {logoutButton}
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
