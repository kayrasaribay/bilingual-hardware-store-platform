import { AdminShell } from "@/components/admin/admin-shell";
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
    <AdminShell
      adminName={admin.fullName}
      logoutButton={
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full rounded border border-border px-3 py-2 text-sm hover:bg-surface-muted"
          >
            Çıkış Yap
          </button>
        </form>
      }
    >
      {children}
    </AdminShell>
  );
}
