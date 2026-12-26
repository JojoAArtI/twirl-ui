"use client";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type LetterScatterProps = {
  text?: string;
  /** How far letters fly, 0 to 1 of the container. */
  spread?: number;
  /** Seconds between gather and scatter. */
  hold?: number;
  className?: string;
};

export function LetterScatter({ text = "PD7", spread = 0.8, hold = 1.6, className = "" }: LetterScatterProps) {
  const [scattered, setScattered] = useState(false);
  useEffect(() => { const t = setInterval(() => setScattered((s) => !s), hold * 1000); return () => clearInterval(t); }, [hold]);
  const box = useRef<HTMLElement>(null);
  const [size, setSize] = useState({ w: 800, h: 480 });
  useEffect(() => { const el = box.current!; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  const targets = useMemo(() => Array.from(text).map(() => ({ x: Math.random() - 0.5, y: Math.random() - 0.5 })), [text, spread]);
  return (
    <section ref={box} className={`relative grid h-[480px] w-full place-items-center overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`} aria-label={text}>
      <div className="relative flex gap-2">
        {Array.from(text).map((c, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="text-5xl font-medium text-[var(--twirl-fg,#111)] md:text-7xl"
            animate={scattered ? { x: targets[i].x * size.w * spread, y: targets[i].y * size.h * spread, rotate: targets[i].x * 40 } : { x: 0, y: 0, rotate: 0 }}
            transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
            style={{ display: "inline-block" }}
          >
            {c}
          </motion.span>
        ))}
      </div>
    </section>
  );
}
