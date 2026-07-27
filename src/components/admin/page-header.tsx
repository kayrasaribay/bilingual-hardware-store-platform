import Link from "next/link";

/** Liste sayfalarının ortak başlığı ve birincil eylemi. */
type PageHeaderProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
};

export function PageHeader({ title, description, actionLabel, actionHref }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        {description ? <p className="mt-1 text-sm text-foreground-muted">{description}</p> : null}
      </div>

      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          {actionLabel}
        </Link>
      ) : null}
    </header>
  );
}
