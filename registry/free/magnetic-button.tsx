"use client";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, type ReactNode } from "react";

export type MagneticButtonProps = {
  children?: ReactNode;
  /** 0 to 1. How far the button follows the cursor. */
  strength?: number;
  /** Spring stiffness. Higher snaps faster. */
  stiffness?: number;
  className?: string;
  onClick?: () => void;
};

export function MagneticButton({ children = "Hover me", strength = 0.4, stiffness = 180, className = "", onClick }: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness, damping: 15, mass: 0.3 });
  const y = useSpring(useMotionValue(0), { stiffness, damping: 15, mass: 0.3 });
  const tx = useSpring(useMotionValue(0), { stiffness, damping: 15, mass: 0.3 });
  const ty = useSpring(useMotionValue(0), { stiffness, damping: 15, mass: 0.3 });

  function move(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    x.set(dx * strength); y.set(dy * strength);
    tx.set(dx * strength * 0.5); ty.set(dy * strength * 0.5);
  }
  function reset() { x.set(0); y.set(0); tx.set(0); ty.set(0); }

  return (
    <motion.button
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      onClick={onClick}
      style={{ x, y }}
      className={`relative inline-flex h-14 items-center justify-center rounded-full border border-[var(--twirl-fg)]/10 bg-[var(--twirl-fg)]/[0.04] px-8 font-medium text-[var(--twirl-fg,#111)] backdrop-blur transition-colors hover:border-[var(--twirl-accent,#ff5a1f)]/60 hover:bg-[var(--twirl-accent,#ff5a1f)]/15 ${className}`}
    >
      <motion.span style={{ x: tx, y: ty }} className="relative">{children}</motion.span>
    </motion.button>
  );
}
