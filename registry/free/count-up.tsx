"use client";
import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

export type CountUpProps = {
  to?: number;
  from?: number;
  /** Seconds. */
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Use locale separators like 12,400. */
  separators?: boolean;
  className?: string;
};

export function CountUp({
  to = 12400,
  from = 0,
  duration = 2,
  decimals = 0,
  prefix = "",
  suffix = "+",
  separators = true,
  className = "",
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    const fmt = (v: number) =>
      prefix + (separators ? v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : v.toFixed(decimals)) + suffix;
    // Write straight to the DOM: no re-render per frame. The span keeps a single text child so React and this stay in sync.
    const c = animate(from, to, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = fmt(v); } });
    return () => c.stop();
  }, [inView, to, from, duration, decimals, prefix, suffix, separators]);
  return <span ref={ref} className={`font-semibold tabular-nums tracking-tight text-[var(--twirl-fg,#111)] text-6xl ${className}`}>{`${prefix}${from}${suffix}`}</span>;
}
