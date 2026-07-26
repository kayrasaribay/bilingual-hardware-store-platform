import { requireAdmin } from "@/server/auth/session";

/**
 * Geçici gösterge paneli. Kartlar ve menü Aşama 4'te eklenecektir.
 */
export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  return (
    <div className="space-y-2">
      <h1 className="text-lg font-semibold">Hoş geldiniz, {admin.fullName}</h1>
      <p className="text-sm text-[var(--color-foreground-muted)]">
        Gösterge paneli içerikleri sonraki aşamada eklenecektir.
      </p>
    </div>
  );
}
