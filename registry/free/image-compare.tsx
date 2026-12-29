"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type ImageCompareProps = {
  /** Use two versions of one picture. Matching framing is what makes it work. */
  before?: string;
  after?: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Start position, 0-100. */
  start?: number;
  labels?: boolean;
  vertical?: boolean;
  /** Sweeps once when it is first seen. */
  hint?: boolean;
  className?: string;
};

/** One picture, two states. The divider has weight: it swings after your hand and the grip stretches with speed. */
export function ImageCompare({ before = "/demo/25.webp", after = "/demo/26.webp", beforeLabel = "Morning", afterLabel = "Midday", start = 50, labels = true, vertical = false, hint = true, className = "" }: ImageCompareProps) {
  const box = useRef<HTMLDivElement>(null), held = useRef(false), touched = useRef(false), seen = useInView(box, { once: true, amount: 0.6 }), reduced = useReducedMotion();
  const goal = useMotionValue(start), spring = useSpring(goal, { stiffness: 420, damping: 30, mass: 0.7 }), pos = reduced ? goal : spring;
  const [now, setNow] = useState(start);
  const edge = useTransform(pos, (v) => `${v}%`), clip = useTransform(pos, (v) => (vertical ? `inset(0 0 ${100 - v}% 0)` : `inset(0 ${100 - v}% 0 0)`));
  const pull = useTransform(useVelocity(pos), [-260, 0, 260], [1.45, 1, 1.45], { clamp: true }), thin = useTransform(pull, (v) => 1 / Math.sqrt(v));
  const left = useTransform(pos, [8, 26], [0, 1]), right = useTransform(pos, [74, 92], [1, 0]);
  const set = (v: number) => { const n = Math.max(0, Math.min(100, v)); goal.set(n); setNow(Math.round(n)); };
  useEffect(() => { goal.set(start); setNow(start); }, [start, goal]);
  useEffect(() => {
    if (!hint || !seen || reduced || touched.current) return;
    const run = animate(goal, [start, 18, 82, start], { duration: 2.6, delay: 0.4, ease: "easeInOut" });
    return () => run.stop();
  }, [hint, seen, reduced, start, goal]);
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); set(((vertical ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width)) * 100); };
  const image = "absolute inset-0 h-full w-full object-cover", tag = "pointer-events-none absolute rounded-full bg-[var(--twirl-ink,#1a1a1a)] px-4 py-1.5 text-lg font-bold tracking-[-0.02em] text-[var(--twirl-paper,#f6f6f6)]";
  return (
    <div
      ref={box}
      onPointerDown={(e) => { held.current = touched.current = true; goal.stop(); e.currentTarget.setPointerCapture(e.pointerId); at(e); }}
      onPointerMove={(e) => { if (held.current) at(e); }} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}
      className={`relative aspect-[4/5] w-full max-w-md select-none overflow-hidden rounded-[32px] ${vertical ? "cursor-row-resize touch-none" : "cursor-col-resize touch-pan-y"} ${className}`}
    >
      <img src={after} alt={afterLabel} draggable={false} className={image} />
      <motion.img src={before} alt={beforeLabel} draggable={false} className={image} style={{ clipPath: clip }} />
      {labels && <><motion.span className={`${tag} left-5 top-5`} style={{ opacity: left }}>{beforeLabel}</motion.span><motion.span className={`${tag} right-5 ${vertical ? "bottom-5" : "top-5"}`} style={{ opacity: right }}>{afterLabel}</motion.span></>}
      <motion.div className={`absolute ${vertical ? "inset-x-0 -mt-px h-[3px]" : "inset-y-0 -ml-px w-[3px]"} bg-[var(--twirl-paper,#f6f6f6)]`} style={vertical ? { top: edge } : { left: edge }}>
        <motion.button
          type="button" role="slider" aria-label={`${beforeLabel} and ${afterLabel}`} aria-valuenow={now} aria-valuemin={0} aria-valuemax={100} aria-orientation={vertical ? "vertical" : "horizontal"}
          onKeyDown={(e) => { const d = { ArrowLeft: -4, ArrowUp: vertical ? -4 : 4, ArrowRight: 4, ArrowDown: vertical ? 4 : -4, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); touched.current = true; goal.stop(); set(goal.get() + d); } }}
          className="absolute left-1/2 top-1/2 -ml-8 -mt-8 grid h-16 w-16 place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)]" style={vertical ? { scaleY: pull, scaleX: thin } : { scaleX: pull, scaleY: thin }}
        >
          <svg aria-hidden width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={vertical ? "rotate-90" : ""}><path d="M8 6L2.5 12L8 18M16 6L21.5 12L16 18" /></svg>
        </motion.button>
      </motion.div>
    </div>
  );
}
