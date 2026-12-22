"use client";
import { motion } from "motion/react";

export type EchoTypeProps = {
  word?: string;
  rows?: number;
  cols?: number;
  /** Seconds between echoes. */
  stagger?: number;
  className?: string;
};

export function EchoType({ word = "SUMMER 22", rows = 9, cols = 6, stagger = 0.03, className = "" }: EchoTypeProps) {
  const cr = (rows - 1) / 2, cc = (cols - 1) / 2;
  return (
    <section className={`grid h-[560px] w-full place-items-center overflow-hidden bg-[var(--twirl-ink,#111)] ${className}`} aria-label={word}>
      <div className="grid gap-x-6 gap-y-3" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols), c = i % cols;
          const d = Math.hypot(r - cr, (c - cc) * 1.5);
          const center = d < 0.8;
          return (
            <motion.span
              key={i}
              aria-hidden
              className={`whitespace-nowrap font-medium tracking-tight ${center ? "text-[var(--twirl-paper,#f1eee6)]" : "text-[var(--twirl-paper,#f1eee6)]/40"}`}
              style={{ fontSize: center ? 18 : 12 }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: [0, 1, center ? 1 : 0.5], scale: 1 }}
              transition={{ duration: 0.6, delay: d * stagger * 8, repeat: Infinity, repeatType: "reverse", repeatDelay: 1.5 }}
            >
              {word}
            </motion.span>
          );
        })}
      </div>
    </section>
  );
}
