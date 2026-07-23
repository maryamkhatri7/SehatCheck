export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_1px_2px_rgba(30,27,46,0.04),0_8px_24px_-12px_rgba(30,27,46,0.08)] ${className}`}
    >
      {children}
    </div>
  );
}

const badgeStyles = {
  routine: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
  urgent: "bg-[var(--color-gold)]/15 text-[var(--color-gold)]",
  emergency: "bg-[var(--color-urgent-soft)] text-[var(--color-urgent)]",
  pending: "bg-[var(--color-gold)]/15 text-[var(--color-gold)]",
  confirmed: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
  completed: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
  cancelled: "bg-[var(--color-urgent-soft)] text-[var(--color-urgent)]",
};

export function Badge({ children, tone = "routine" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
        badgeStyles[tone] || badgeStyles.routine
      }`}
    >
      {children}
    </span>
  );
}
