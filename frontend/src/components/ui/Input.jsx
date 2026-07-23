import { forwardRef } from "react";

const Input = forwardRef(({ label, error, className = "", ...props }, ref) => {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">
          {label}
        </span>
      )}
      <input
        ref={ref}
        className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[var(--color-ink)] outline-none transition-colors placeholder:text-[var(--color-ink-soft)]/60 ${
          error
            ? "border-[var(--color-urgent)]"
            : "border-[var(--color-border)] focus:border-[var(--color-primary)]"
        } ${className}`}
        {...props}
      />
      {error && (
        <span className="mt-1 block text-xs text-[var(--color-urgent)]">{error}</span>
      )}
    </label>
  );
});

Input.displayName = "Input";
export default Input;
