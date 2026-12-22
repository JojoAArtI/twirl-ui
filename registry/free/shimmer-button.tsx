"use client";
import type { ButtonHTMLAttributes } from "react";

export type ShimmerButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Sweep color. Defaults to white. */
  shimmer?: string;
  /** Seconds per sweep. */
  speed?: number;
  rounded?: boolean;
};

const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-6 text-sm", lg: "h-14 px-8 text-base" };
const variants = {
  solid: "bg-[var(--k-accent,#ff5a1f)] text-[var(--k-fg)] shadow-[0_0_40px_-10px_var(--k-accent,#ff5a1f)]",
  outline: "border border-[var(--k-fg)]/15 bg-[var(--k-fg)]/[0.03] text-[var(--k-fg,#111)]",
  ghost: "bg-transparent text-[var(--k-fg,#111)] hover:bg-[var(--k-fg)]/5",
};

export function ShimmerButton({
  variant = "solid",
  size = "md",
  shimmer = "rgba(255,255,255,0.55)",
  speed = 2.4,
  rounded = true,
  className = "",
  children = "Get started",
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden font-medium transition-transform duration-300 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--k-accent,#ff5a1f)] ${rounded ? "rounded-full" : "rounded-[var(--k-radius,6px)]"} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(110deg, transparent 35%, ${shimmer} 50%, transparent 65%)`,
          backgroundSize: "200% 100%",
          animation: `k-shimmer ${speed}s linear infinite`,
          mixBlendMode: "overlay",
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
