import { requireAdmin } from "@/server/auth/session";

import { logoutAction } from "./actions";

/**
 * Korumalı yönetim paneli yerleşimi.
 * Bu kontrol tek güvenlik katmanı değildir; her sunucu eylemi ve veri değişikliği
 * yetkilendirmeyi ayrıca doğrular (şartname 27.3).
 */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
        <span className="text-sm font-medium">Yönetim Paneli</span>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-[var(--color-foreground-muted)]">{admin.fullName}</span>
          <form action={logoutAction}>
            <button type="submit" className="rounded border border-[var(--color-border)] px-3 py-1">
              Çıkış
            </button>
          </form>
        </div>
      </header>
      <main className="p-4">{children}</main>
    </div>
  );
}
