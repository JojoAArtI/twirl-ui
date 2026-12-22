"use client";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useState, type ReactNode } from "react";

export type CustomCursorProps = {
  /** Cursor size in px. Grows over elements with data-cursor. */
  size?: number;
  /** Invert whatever is underneath. */
  blend?: boolean;
  /** Spring stiffness of the trailing ring. */
  stiffness?: number;
  children?: ReactNode;
  className?: string;
};

export function CustomCursor({ size = 20, blend = true, stiffness = 260, children, className = "" }: CustomCursorProps) {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness, damping: 24 }), sy = useSpring(y, { stiffness, damping: 24 });
  const [label, setLabel] = useState<string | null>(null);
  return (
    <div
      className={`relative h-[480px] w-full cursor-none overflow-hidden bg-[var(--twirl-bg,#f1eee6)] ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left); y.set(e.clientY - r.top);
        setLabel((e.target as HTMLElement).closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? null);
      }}
      onPointerLeave={() => { x.set(-100); y.set(-100); }}
    >
      {children ?? (
        <div className="grid h-full place-items-center">
          <div className="flex gap-10 text-6xl font-semibold tracking-tighter text-[var(--twirl-fg,#111)] md:text-8xl">
            <span data-cursor="View">Work</span>
            <span data-cursor="Read">About</span>
            <span data-cursor="Say hi">Contact</span>
          </div>
        </div>
      )}
      <motion.div
        aria-hidden
        className={`pointer-events-none absolute left-0 top-0 grid place-items-center rounded-full ${blend ? "bg-white mix-blend-difference" : "bg-[var(--twirl-accent,#ff5a1f)]"}`}
        style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
        animate={{ width: label ? size * 5 : size, height: label ? size * 5 : size }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
      >
        {label && <span className="text-xs font-semibold uppercase tracking-wider text-black">{label}</span>}
      </motion.div>
    </div>
  );
}
