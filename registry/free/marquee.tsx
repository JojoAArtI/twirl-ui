"use client";
import type { ReactNode } from "react";

export type MarqueeProps = {
  items?: ReactNode[];
  direction?: "left" | "right" | "up" | "down";
  /** Seconds per full loop. */
  duration?: number;
  gap?: number;
  pauseOnHover?: boolean;
  /** Fade the edges. */
  fade?: boolean;
  className?: string;
};

const demo = ["Aurora", "Nebula", "Vertex", "Quanta", "Helix", "Orbit", "Lumen", "Pulse"];

export function Marquee({
  items = demo.map((d) => <span key={d} className="text-2xl font-semibold text-[var(--twirl-fg)]/40">{d}</span>),
  direction = "left",
  duration = 30,
  gap = 48,
  pauseOnHover = true,
  fade = true,
  className = "",
}: MarqueeProps) {
  const vertical = direction === "up" || direction === "down";
  const reverse = direction === "right" || direction === "down";
  const mask = vertical
    ? "linear-gradient(to bottom, transparent, #000 15%, #000 85%, transparent)"
    : "linear-gradient(to right, transparent, #000 15%, #000 85%, transparent)";
  return (
    <div
      className={`group flex overflow-hidden ${vertical ? "h-80 flex-col" : "w-full"} ${className}`}
      style={{ maskImage: fade ? mask : undefined, WebkitMaskImage: fade ? mask : undefined, ["--twirl-gap" as string]: `${gap}px` }}
    >
      <div
        className={`flex shrink-0 ${vertical ? "flex-col" : ""} ${pauseOnHover ? "group-hover:[animation-play-state:paused]" : ""}`}
        style={{
          gap,
          animation: `${vertical ? "twirl-marquee-y" : "twirl-marquee"} ${duration}s linear infinite ${reverse ? "reverse" : "normal"}`,
        }}
      >
        {/* Two copies so the loop is seamless. */}
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1} className={`flex shrink-0 items-center ${vertical ? "flex-col" : ""}`} style={{ gap }}>
            {items}
          </div>
        ))}
      </div>
    </div>
  );
}
