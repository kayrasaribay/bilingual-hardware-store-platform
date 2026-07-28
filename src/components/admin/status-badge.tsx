/** Liste ekranlarındaki durum etiketi (şartname 18.3). */
type StatusBadgeProps = {
  label: string;
  tone: "neutral" | "positive" | "warning" | "muted";
};

const TONES: Record<StatusBadgeProps["tone"], string> = {
  neutral: "border-border bg-surface-muted text-foreground",
  positive: "border-emerald-300 bg-emerald-50 text-emerald-800",
  warning: "border-amber-300 bg-amber-50 text-amber-900",
  muted: "border-border bg-surface text-foreground-muted",
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${TONES[tone]}`}
    >
      {label}
    </span>
  );
}
