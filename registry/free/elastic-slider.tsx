"use client";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRef, useState } from "react";

export type ElasticSliderProps = {
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  onChange?: (value: number) => void;
  color?: string;
  /** How far it stretches when pulled past the end, in px. */
  stretch?: number;
  className?: string;
};

/** A slider made of rubber: it swells under your finger and stretches when you pull past the end. */
export function ElasticSlider({ label = "Volume", min = 0, max = 100, step = 1, defaultValue = 60, unit = "", onChange, color = "var(--twirl-accent,#ff5a1f)", stretch = 40, className = "" }: ElasticSliderProps) {
  const [v, setV] = useState(defaultValue);
  const [held, setHeld] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const pull = useMotionValue(0);
  const scaleX = useTransform(pull, (p) => 1 + Math.abs(p) / (track.current?.offsetWidth || 400));
  const scaleY = useTransform(pull, (p) => 1 - Math.min(Math.abs(p) / 160, 0.35));
  const originX = useTransform(pull, (p) => (p < 0 ? 1 : 0));
  const set = (n: number) => {
    const places = (String(step).split(".")[1] ?? "").length;
    const next = Number(Math.min(max, Math.max(min, min + Math.round((n - min) / step) * step)).toFixed(places));
    setV(next); if (next !== v) onChange?.(next);
  };
  const drag = (e: React.PointerEvent) => {
    const r = track.current!.parentElement!.getBoundingClientRect(), x = e.clientX;
    set(min + ((x - r.left) / r.width) * (max - min));
    const past = x < r.left ? x - r.left : x > r.right ? x - r.right : 0;
    pull.set(Math.sign(past) * stretch * (1 - Math.exp(-Math.abs(past) / 90))); // the further out, the harder it pulls back
  };
  const release = () => { setHeld(false); animate(pull, 0, { type: "spring", stiffness: 420, damping: 11 }); };
  const pct = ((v - min) / (max - min)) * 100;
  return (
    <div className={`w-full max-w-md ${className}`}>
      <div className="mb-3 flex items-baseline justify-between text-[var(--twirl-fg,#1a1a1a)]">
        <span className="font-semibold">{label}</span>
        <motion.span className="text-3xl font-extrabold tabular-nums tracking-[-0.03em]" animate={{ scale: held ? 1.15 : 1 }} style={{ originX: 1 }}>{v}{unit}</motion.span>
      </div>
      <div
        role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={`${v}${unit}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); drag(e); }}
        onPointerMove={(e) => { if (held) drag(e); }}
        onPointerUp={release} onPointerCancel={release}
        onKeyDown={(e) => {
          const to = { ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, PageUp: v + step * 10, PageDown: v - step * 10, Home: min, End: max }[e.key];
          if (to === undefined) return;
          e.preventDefault(); set(to);
          if (to > max || to < min) { pull.set(to > max ? 14 : -14); release(); }
        }}
        className="relative flex h-14 cursor-grab touch-none items-center rounded-full active:cursor-grabbing"
      >
        <motion.div ref={track} className="relative w-full overflow-hidden rounded-full bg-[var(--twirl-fg,#1a1a1a)]/12" initial={false} animate={{ height: held ? 40 : 22 }} transition={{ type: "spring", stiffness: 400, damping: 20 }} style={{ scaleX, scaleY, originX }}>
          <div className="h-full" style={{ width: `${pct}%`, background: color }} />
        </motion.div>
      </div>
    </div>
  );
}
