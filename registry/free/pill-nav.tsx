"use client";
import { motion } from "motion/react";
import { useId, useState } from "react";

export type PillNavProps = {
  /** Comma separated labels. */
  items?: string;
  variant?: "pill" | "underline" | "invert";
  /** Spring bounce of the indicator. */
  bounce?: number;
  onChange?: (index: number) => void;
  className?: string;
};

export function PillNav({ items = "Work, Studio, Journal, Shop, Contact", variant = "pill", bounce = 0.25, onChange, className = "" }: PillNavProps) {
  const labels = items.split(",").map((s) => s.trim()).filter(Boolean);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const at = hover ?? active;
  return (
    <nav className={`relative inline-flex max-w-full overflow-x-auto rounded-full [scrollbar-width:none] border border-[var(--twirl-fg,#111)]/15 p-1 ${className}`} onPointerLeave={() => setHover(null)}>
      {labels.map((l, i) => (
        <button
          key={l}
          onClick={() => { setActive(i); onChange?.(i); }}
          onPointerEnter={() => setHover(i)}
          aria-current={active === i ? "page" : undefined}
          className={`relative z-10 shrink-0 whitespace-nowrap px-5 py-2 text-sm font-medium transition-colors ${variant !== "underline" && at === i ? "text-[var(--twirl-bg,#f6f6f6)]" : "text-[var(--twirl-fg,#111)]"}`}
          style={variant === "invert" ? { mixBlendMode: "difference", color: "#fff" } : undefined}
        >
          {at === i && (
            <motion.span
              layoutId={id}
              className={`absolute -z-10 ${variant === "underline" ? "inset-x-3 bottom-1 h-0.5 bg-[var(--twirl-accent,#ff5a1f)]" : variant === "invert" ? "inset-0 rounded-full bg-white" : "inset-0 rounded-full bg-[var(--twirl-fg,#111)]"}`}
              transition={{ type: "spring", bounce, duration: 0.5 }}
            />
          )}
          {l}
        </button>
      ))}
    </nav>
  );
}
