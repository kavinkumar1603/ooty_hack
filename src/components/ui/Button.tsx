import React from "react";
import clsx from "clsx";

type Variant = "primary" | "sand" | "leaf" | "outline" | "outlineDark" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[var(--olive)] text-white hover:bg-[var(--olive-deep)] shadow-[var(--shadow-xs)]",
  leaf:
    "bg-[var(--leaf)] text-white hover:bg-[#547a0e] shadow-[var(--shadow-xs)]",
  sand:
    "bg-[var(--sage-wave)] text-[#23251B] hover:brightness-95 shadow-[var(--shadow-xs)]",
  outline:
    "border border-[var(--hairline-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]",
  outlineDark:
    "border border-white/45 text-white hover:border-white hover:bg-white/10",
  ghost:
    "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]",
  danger:
    "border border-alert/40 text-alert hover:bg-alert/10",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-4 py-1.5 text-[11px] gap-1.5",
  md: "px-5 py-2.5 text-xs gap-2",
  lg: "px-7 py-3 text-xs gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  arrow = false,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={clsx(
        "group inline-flex items-center justify-center rounded-[5px] font-sans font-bold uppercase tracking-[0.1em] transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
    >
      <span>{children}</span>
      {arrow && (
        <span
          aria-hidden="true"
          className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
        >
          ▸
        </span>
      )}
    </button>
  );
}
