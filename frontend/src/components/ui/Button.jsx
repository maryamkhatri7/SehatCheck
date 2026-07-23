import { motion } from "framer-motion";

const variants = {
  primary:
    "bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] text-white hover:brightness-110 shadow-[0_4px_14px_-4px_rgba(79,70,229,0.5)]",
  outline:
    "border border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] bg-white",
  ghost: "text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-soft)]",
  danger: "bg-[var(--color-urgent)] text-white hover:opacity-90",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  type = "button",
  onClick,
  className = "",
  ...props
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
      )}
      {children}
    </motion.button>
  );
}
