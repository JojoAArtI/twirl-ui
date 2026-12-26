"use client";
import type { ReactNode } from "react";

export type GridBackgroundProps = {
  pattern?: "grid" | "dots" | "lines";
  /** Cell size in px. */
  size?: number;
  color?: string;
  /** Radial fade toward the edges. */
  vignette?: boolean;
  /** Glow in the center using the accent color. */
  glow?: boolean;
  children?: ReactNode;
  className?: string;
};

export function GridBackground({
  pattern = "grid",
  size = 40,
  color = "rgba(255,255,255,0.08)",
  vignette = true,
  glow = true,
  children,
  className = "",
}: GridBackgroundProps) {
  const bg = {
    grid: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
    dots: `radial-gradient(${color} 1.5px, transparent 1.5px)`,
    lines: `linear-gradient(90deg, ${color} 1px, transparent 1px)`,
  }[pattern];
  const mask = "radial-gradient(ellipse at center, #000 30%, transparent 75%)";
  return (
    <div className={`relative isolate flex min-h-[360px] w-full items-center justify-center overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`}>
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ backgroundImage: bg, backgroundSize: `${size}px ${size}px`, maskImage: vignette ? mask : undefined, WebkitMaskImage: vignette ? mask : undefined }}
      />
      {glow && (
        <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--twirl-accent,#ff5a1f)] opacity-30 blur-[100px]" />
      )}
      {children ?? <p className="font-mono text-sm text-[var(--twirl-fg)]/50">your content here</p>}
    </div>
  );
}
