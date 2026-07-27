import Link from "next/link";

/**
 * Boş liste durumu (şartname 41.1). Her boş durumda kullanıcıya uygun sonraki
 * eylem sunulur.
 */
type EmptyStateProps = {
  message: string;
  actionLabel: string;
  actionHref: string;
};

export function EmptyState({ message, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-border p-8 text-center">
      <p className="text-sm text-foreground-muted">{message}</p>
      <Link
        href={actionHref}
        className="mt-3 inline-block rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
