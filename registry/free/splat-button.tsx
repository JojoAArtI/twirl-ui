"use client";
import { motion } from "motion/react";
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export type SplatButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  /** Drops thrown per click. */
  drops?: number;
  /** How far they fly, in px. */
  spread?: number;
  colors?: string[];
  /** Drops fuse like liquid instead of flying as dots. */
  gooey?: boolean;
  children?: ReactNode;
};

type Drop = { x: number; y: number; r: number; c: string; d: number };

/** Every click throws ink out of the button. */
export function SplatButton({ drops = 18, spread = 150, colors = ["var(--twirl-accent,#ff5a1f)", "var(--twirl-accent-2,#2440ff)", "var(--twirl-fg,#1a1a1a)"], gooey = true, children = "Make a mess", className = "", onClick, ...props }: SplatButtonProps) {
  const id = `splat${useId().replace(/\W/g, "")}`;
  const [bursts, setBursts] = useState<{ id: number; drops: Drop[] }[]>([]);
  const fire = () => {
    const id = Math.random();
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1500); // the slowest drop is gone after 1.35s
    setBursts((b) => [...b.slice(-3), {
    id,
    drops: Array.from({ length: drops }, (_, i) => {
      const a = (i / drops) * Math.PI * 2 + Math.random() * 0.6, far = spread * (0.45 + Math.random() * 0.65);
      return { x: Math.cos(a) * far * 1.25, y: Math.sin(a) * far * 0.8, r: 8 + Math.random() * 24, c: colors[i % colors.length], d: 0.6 + Math.random() * 0.5 };
    }),
    }]);
  };
  return (
    <span className="relative isolate inline-block">
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7" /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9" /></filter></svg>
      <span aria-hidden className="pointer-events-none absolute -z-10" style={{ inset: -spread * 1.6, filter: gooey ? `url(#${id})` : undefined }}>
          {bursts.map((b) => (
            <span key={b.id}>
              {b.drops.map((p, i) => (
                <motion.span
                  key={i}
                  className="absolute left-1/2 top-1/2 rounded-full"
                  style={{ width: p.r * 2, height: p.r * 2, marginLeft: -p.r, marginTop: -p.r, background: p.c }}
                  initial={{ x: 0, y: 0, scale: 0.6 }}
                  animate={{ x: p.x, y: [0, p.y, p.y + 46], scale: [0.6, 1, 0] }}
                  transition={{ duration: p.d + 0.25, ease: [0.16, 0.9, 0.3, 1], y: { duration: p.d + 0.25, times: [0, 0.55, 1], ease: ["easeOut", "easeIn"] }, scale: { duration: p.d + 0.25, times: [0, 0.3, 1] } }}
                />
              ))}
            </span>
          ))}
      </span>
      <motion.span className="inline-block" whileTap={{ scale: 0.88 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
        <button type="button" onClick={(e) => { fire(); onClick?.(e); }} className={`h-16 rounded-full bg-[var(--twirl-fg,#1a1a1a)] px-10 font-semibold text-[var(--twirl-bg,#f6f6f6)] ${className}`} {...props}>{children}</button>
      </motion.span>
    </span>
  );
}
