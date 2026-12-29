"use client";
import { animate, AnimatePresence, motion, useAnimationFrame, useInView, useMotionValue, usePresence, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type WhipTextProps = {
  /** Lines to cycle through, split with |. */
  lines?: string;
  /** Seconds each line stays. */
  hold?: number;
  /** How far away words start, in px. */
  distance?: number;
  /** Strength of the motion blur, 0 turns it off. */
  blur?: number;
  className?: string;
};

function Word({ children, i, distance, blur }: { children: string; i: number; distance: number; blur: number }) {
  const [here, remove] = usePresence();
  const el = useRef<HTMLSpanElement>(null), gauss = useRef<SVGFEGaussianBlurElement>(null);
  const id = `whip${useId().replace(/\W/g, "")}`;
  const side = i % 2 ? 1 : -1;
  const x = useMotionValue(side * distance), y = useMotionValue(distance * 0.35 * (i % 3 === 1 ? -1 : 1)), rotate = useMotionValue(side * 16), opacity = useMotionValue(0);

  useEffect(() => {
    const spring = { type: "spring", stiffness: 210, damping: 21, delay: i * 0.09 } as const;
    const quick = { duration: 0.32, ease: [0.6, 0, 0.9, 0.4], delay: i * 0.03 } as const;
    const all = here
      ? [animate(x, 0, spring), animate(y, 0, spring), animate(rotate, 0, { ...spring, stiffness: 150, damping: 12 }), animate(opacity, 1, { duration: 0.12, delay: i * 0.09 })]
      : [animate(y, -distance * 0.6, quick), animate(rotate, -side * 7, quick), animate(opacity, 0, { ...quick, onComplete: remove })];
    return () => all.forEach((a) => a.stop());
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps

  // Blur along the direction of travel, like a camera shutter would.
  useAnimationFrame(() => {
    const bx = Math.min(Math.abs(x.getVelocity()) * 0.005 * blur, 40), by = Math.min(Math.abs(y.getVelocity()) * 0.005 * blur, 40), on = bx + by > 0.5;
    if (on) gauss.current?.setAttribute("stdDeviation", `${bx.toFixed(1)} ${by.toFixed(1)}`);
    if (el.current) el.current.style.filter = on ? `url(#${id})` : "";
  });
  return (
    <motion.span ref={el} className="inline-block whitespace-nowrap" style={{ x, y, rotate, opacity }}>
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur ref={gauss} stdDeviation="0" /></filter></svg>
      {children}
    </motion.span>
  );
}

/** Words thrown into place from both sides, smeared by their own speed. */
export function WhipText({ lines = "Never sit still|Move with purpose|Land every time", hold = 1.9, distance = 420, blur = 1, className = "" }: WhipTextProps) {
  const list = useMemo(() => lines.split("|").map((l) => l.trim()).filter(Boolean), [lines]);
  const ref = useRef<HTMLParagraphElement>(null);
  const seen = useInView(ref, { amount: 0.4 }), reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen || list.length < 2) return;
    const t = setInterval(() => setN((v) => v + 1), hold * 1000 + 700);
    return () => clearInterval(t);
  }, [seen, list, hold]);
  const line = list[n % list.length] ?? "";
  return (
    <p ref={ref} className={`grid w-full place-items-center overflow-y-visible py-[.4em] [overflow-x:clip] text-center text-5xl font-extrabold leading-[1.05] tracking-[-0.05em] text-[var(--twirl-fg,#1a1a1a)] md:text-8xl ${className}`}>
      <span className="sr-only">{list.join(". ")}</span>
      {reduced ? <span aria-hidden>{line}</span> : (
        <AnimatePresence>
          {seen && <motion.span key={n} aria-hidden className="relative flex flex-wrap justify-center gap-x-[.24em] [grid-area:1/1]">{line.split(/\s+/).map((w, i) => <Word key={i} i={i} distance={distance} blur={blur}>{w}</Word>)}</motion.span>}
        </AnimatePresence>
      )}
    </p>
  );
}
