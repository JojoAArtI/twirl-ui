"use client";
import { useRef, type ReactNode } from "react";

export type SpotlightCardProps = {
  children?: ReactNode;
  /** Glow color. */
  color?: string;
  /** Glow radius in px. */
  size?: number;
  /** Also light up the border under the cursor. */
  borderGlow?: boolean;
  className?: string;
};

export function SpotlightCard({
  children,
  color = "var(--k-accent,#ff5a1f)",
  size = 320,
  borderGlow = true,
  className = "",
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  // CSS vars instead of state: no re-render per pointer move.
  function move(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    ref.current!.style.setProperty("--x", `${e.clientX - r.left}px`);
    ref.current!.style.setProperty("--y", `${e.clientY - r.top}px`);
  }
  return (
    <div
      ref={ref}
      onPointerMove={move}
      className={`group relative overflow-hidden rounded-[var(--k-radius,6px)] border border-[var(--k-fg)]/[0.08] bg-[var(--k-surface,#e6e2d7)] p-8 ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(${size}px circle at var(--x) var(--y), color-mix(in oklab, ${color} 22%, transparent), transparent 70%)` }}
      />
      {borderGlow && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            padding: 1,
            background: `radial-gradient(${size * 0.7}px circle at var(--x) var(--y), ${color}, transparent 70%)`,
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}
      <div className="relative">
        {children ?? (
          <>
            <div className="mb-4 h-10 w-10 rounded-xl bg-[var(--k-fg)]/5 ring-1 ring-[var(--k-fg)]/10" />
            <h3 className="text-lg font-semibold text-[var(--k-fg,#111)]">Spotlight card</h3>
            <p className="mt-2 text-sm text-[var(--k-muted,#8b8b97)]">Move your cursor across. The glow tracks it with zero re-renders.</p>
          </>
        )}
      </div>
    </div>
  );
}
