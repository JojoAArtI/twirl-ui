"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export type OdometerProps = {
  value?: number;
  /** Seconds per roll. */
  duration?: number;
  /** Shuffle to a random value every few seconds (for demos). */
  auto?: boolean;
  /** Minimum digits, zero padded. */
  pad?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
};

function Digit({ d, duration, delay }: { d: number; duration: number; delay: number }) {
  return (
    <span className="relative inline-block h-[1em] overflow-hidden leading-none" style={{ width: "0.62em" }}>
      <motion.span className="absolute left-0 top-0 flex flex-col" animate={{ y: `${-d}em` }} transition={{ duration, delay, ease: [0.76, 0, 0.24, 1] }}>
        {Array.from({ length: 10 }, (_, n) => <span key={n} className="block h-[1em] text-center">{n}</span>)}
      </motion.span>
    </span>
  );
}

export function Odometer({ value = 2026, duration = 1.2, auto = true, pad = 4, prefix = "", suffix = "", className = "" }: OdometerProps) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setV(Math.floor(Math.random() * 10 ** pad)), duration * 1000 + 1400);
    return () => clearInterval(t);
  }, [auto, pad, duration]);
  const digits = String(Math.max(0, Math.round(v))).padStart(pad, "0").split("").map(Number);
  return (
    <span className={`inline-flex items-baseline text-8xl font-semibold tabular-nums tracking-tighter text-[var(--twirl-fg,#111)] md:text-[10rem] ${className}`} aria-label={`${prefix}${v}${suffix}`}>
      {prefix && <span aria-hidden>{prefix}</span>}
      {digits.map((d, i) => <Digit key={digits.length - i} d={d} duration={duration} delay={(digits.length - i) * 0.06} />)}
      {suffix && <span aria-hidden className="ml-1 text-[0.4em] text-[var(--twirl-accent,#ff5a1f)]">{suffix}</span>}
    </span>
  );
}
