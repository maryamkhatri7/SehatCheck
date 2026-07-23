export default function Tooltip({ text, children, className = "" }) {
  if (!text) return children;
  return (
    <span className={`group relative inline-flex ${className}`}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[14rem] -translate-x-1/2 whitespace-normal rounded-full bg-[var(--color-ink)] px-3 py-1.5 text-center text-xs text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-[var(--color-ink)]" />
      </span>
    </span>
  );
}
