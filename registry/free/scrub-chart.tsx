"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type ScrubChartProps = {
  data?: { label: string; value: number }[];
  title?: string;
  prefix?: string;
  suffix?: string;
  color?: string;
  /** Rounds the line. 0 is straight. */
  smooth?: number;
  /** Seconds the line takes to draw. */
  duration?: number;
  fill?: boolean;
  className?: string;
};

const DATA = [["Jan", 18], ["Feb", 26], ["Mar", 22], ["Apr", 41], ["May", 38], ["Jun", 57], ["Jul", 52], ["Aug", 71], ["Sep", 64], ["Oct", 88], ["Nov", 82], ["Dec", 109]].map(([label, value]) => ({ label: label as string, value: value as number }));
const W = 600, H = 220, PAD = 14;

/** A line chart that draws itself, then lets you scrub through it. */
export function ScrubChart({ data = DATA, title = "Revenue", prefix = "$", suffix = "k", color = "var(--twirl-accent,#ff5a1f)", smooth = 0.35, duration = 1.4, fill = true, className = "" }: ScrubChartProps) {
  const box = useRef<HTMLDivElement>(null), id = useId();
  const seen = useInView(box, { once: true, amount: 0.4 }), still = useReducedMotion();
  const [i, setI] = useState<number | null>(null);
  const at = i ?? data.length - 1;
  const { pts, line } = useMemo(() => {
    const lo = Math.min(...data.map((d) => d.value)), hi = Math.max(...data.map((d) => d.value));
    const pts = data.map((d, k) => [(k / Math.max(data.length - 1, 1)) * W, H - PAD - ((d.value - lo) / (hi - lo || 1)) * (H - PAD * 2)]);
    const line = pts.reduce((s, [x, y], k) => {
      if (!k) return `M${x} ${y}`;
      const [px, py] = pts[k - 1], c = (x - px) * smooth;
      return `${s} C${px + c} ${py} ${x - c} ${y} ${x} ${y}`;
    }, "");
    return { pts, line };
  }, [data, smooth]);
  const spring = { stiffness: 420, damping: 34 };
  const x = useSpring((pts[at][0] / W) * 100, spring), y = useSpring((pts[at][1] / H) * 100, spring);
  const n = useMotionValue(0), shown = useTransform(n, (v) => `${prefix}${Math.round(v).toLocaleString()}${suffix}`);
  const left = useTransform(x, (v) => `${v}%`), top = useTransform(y, (v) => `${v}%`);
  useEffect(() => {
    x.set((pts[at][0] / W) * 100); y.set((pts[at][1] / H) * 100);
    if (!seen) return;
    const c = animate(n, data[at].value, { duration: still ? 0 : i === null ? duration : 0.25 });
    return () => c.stop();
  }, [at, seen, pts]); // eslint-disable-line react-hooks/exhaustive-deps
  const scrub = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (data.length - 1))); };
  const change = at ? data[at].value - data[at - 1].value : 0;
  return (
    <div ref={box} className={`w-full max-w-2xl rounded-[28px] bg-[var(--twirl-bg,#f6f6f6)] p-6 text-[var(--twirl-fg,#1a1a1a)] md:p-8 ${className}`}>
      <div className="flex items-end justify-between">
        <div><p className="font-semibold text-[var(--twirl-muted,#666)]">{title}, {data[at].label}</p><motion.p className="text-5xl font-extrabold tabular-nums tracking-[-0.04em] md:text-6xl">{shown}</motion.p></div>
        <p className="rounded-full bg-[var(--twirl-fg,#1a1a1a)]/8 px-3 py-1 text-sm font-semibold tabular-nums">{change < 0 ? "−" : "+"}{Math.abs(change)}{suffix}</p>
      </div>
      <div
        role="slider" tabIndex={0} aria-label={title} aria-valuemin={0} aria-valuemax={data.length - 1} aria-valuenow={at} aria-valuetext={`${data[at].label}: ${prefix}${data[at].value}${suffix}`}
        onPointerMove={scrub} onPointerDown={scrub} onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
        onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setI(Math.max(0, Math.min(data.length - 1, at + d))); } }}
        className="relative mt-6 cursor-crosshair touch-pan-y rounded-lg" style={{ aspectRatio: `${W} / ${H}` }}
      >
        <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" style={{ color }}>
          <defs>
            <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".35" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient>
            <clipPath id={`${id}c`}><motion.rect y={-20} height={H + 40} initial={{ width: 0 }} animate={seen ? { width: W } : {}} transition={{ duration, ease: [0.65, 0, 0.35, 1] }} /></clipPath>
          </defs>
          {fill && <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#${id}f)`} clipPath={`url(#${id}c)`} />}
          <motion.path d={line} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={seen ? { pathLength: 1 } : {}} transition={{ duration, ease: [0.65, 0, 0.35, 1] }} />
        </svg>
        <motion.span aria-hidden className="absolute inset-y-0 w-px bg-[var(--twirl-fg,#1a1a1a)]" style={{ left }} initial={false} animate={{ opacity: i === null ? 0 : 0.3 }} />
        <motion.span aria-hidden className="absolute -ml-2.5 -mt-2.5 h-5 w-5 rounded-full border-4 border-[var(--twirl-bg,#f6f6f6)] bg-[var(--twirl-fg,#1a1a1a)]" style={{ left, top }} initial={{ scale: 0 }} animate={{ scale: seen ? (i === null ? 1 : 1.4) : 0 }} transition={{ delay: i === null ? duration * 0.9 : 0, type: "spring", stiffness: 400, damping: 18 }} />
      </div>
    </div>
  );
}
