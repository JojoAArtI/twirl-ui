"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export type CapsuleLoaderProps = {
  label?: string;
  /** Seconds to fill. */
  duration?: number;
  /** Fill color. */
  color?: string;
  size?: "sm" | "md" | "lg";
  loop?: boolean;
  className?: string;
};

const sizes = { sm: "h-10 w-32 text-xs", md: "h-14 w-44 text-sm", lg: "h-20 w-64 text-base" };

export function CapsuleLoader({ label = "Capsule", duration = 1.8, color = "var(--twirl-fg,#111)", size = "md", loop = true, className = "" }: CapsuleLoaderProps) {
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!loop) return;
    const t = setTimeout(() => setRun((r) => r + 1), duration * 1000 + 1400);
    return () => clearTimeout(t);
  }, [run, loop, duration]);
  return (
    <div className={`relative isolate overflow-hidden rounded-full bg-[var(--twirl-fg,#111)]/[0.08] font-medium ${sizes[size]} ${className}`} role="progressbar" aria-label={label}>
      <motion.div
        key={run}
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ background: color }}
        initial={{ width: "0%" }}
        animate={{ width: "100%" }}
        transition={{ duration, ease: [0.65, 0, 0.35, 1] }}
      />
      <span className="absolute inset-0 grid place-items-center text-white mix-blend-difference">{label}</span>
    </div>
  );
}
