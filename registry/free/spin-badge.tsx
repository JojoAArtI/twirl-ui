"use client";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useVelocity } from "motion/react";
import { useRef, type ReactNode } from "react";

export type SpinBadgeProps = {
  text?: string;
  /** Diameter in px. */
  size?: number;
  /** Seconds per turn. */
  duration?: number;
  reverse?: boolean;
  /** Scrolling spins it up. */
  scrollBoost?: boolean;
  /** What hovering does. */
  hover?: "stop" | "fast" | "none";
  /** Goes in the middle. */
  children?: ReactNode;
  className?: string;
};

export function SpinBadge({ text = "Available for work, say hello", size = 220, duration = 14, reverse = false, scrollBoost = true, hover = "fast", children, className = "" }: SpinBadgeProps) {
  const rotate = useMotionValue(0), rate = useRef(1), over = useRef(false);
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  useAnimationFrame((_, dt) => {
    if (still) return;
    const want = (over.current ? { stop: 0, fast: 5, none: 1 }[hover] : 1) + (scrollBoost ? Math.abs(velocity.get()) / 250 : 0);
    rate.current += (want - rate.current) * 0.08;
    rotate.set((rotate.get() + ((reverse ? -1 : 1) * rate.current * dt * 0.36) / duration) % 360);
  });
  const chars = [...`${text} • `];
  return (
    <div role="img" aria-label={text} onPointerEnter={() => (over.current = true)} onPointerLeave={() => (over.current = false)} className={`relative grid shrink-0 place-items-center text-[var(--twirl-fg,#1a1a1a)] ${className}`} style={{ width: size, height: size }}>
      <motion.div aria-hidden className="absolute inset-0 will-change-transform" style={{ rotate }}>
        {chars.map((c, i) => (
          <span key={i} className="absolute inset-0 text-center font-bold leading-none" style={{ fontSize: Math.min((size * 4.2) / chars.length, size * 0.2), transform: `rotate(${(i / chars.length) * 360}deg)` }}>{c === "•" ? <span className="text-[var(--twirl-accent,#ff5a1f)]">●</span> : c}</span>
        ))}
      </motion.div>
      {children ?? (
        <span aria-hidden className="grid place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] font-bold text-[var(--twirl-ink,#1a1a1a)]" style={{ width: size * 0.46, height: size * 0.46, fontSize: size * 0.22 }}>↗</span>
      )}
    </div>
  );
}
