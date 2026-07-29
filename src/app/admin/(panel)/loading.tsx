/**
 * Panel sayfaları için yüklenme durumu (şartname 41.2).
 * İçerik gelene kadar iskelet gösterilir; ekran boş kalmaz.
 */
export default function PanelLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">Yükleniyor…</span>

      <div className="h-8 w-56 animate-pulse rounded bg-surface-muted" />
      <div className="h-24 animate-pulse rounded-card bg-surface-muted" />
      <div className="h-64 animate-pulse rounded-card bg-surface-muted" />
    </div>
  );
}
