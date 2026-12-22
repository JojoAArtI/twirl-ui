"use client";
import { motion } from "motion/react";
import { useState } from "react";

export type RgbSplitImageProps = {
  src?: string;
  alt?: string;
  /** Max channel offset in px. */
  amount?: number;
  /** Keep glitching on a loop instead of only on hover. */
  idle?: boolean;
  className?: string;
};

export function RgbSplitImage({ src = "/demo/17.webp", alt = "", amount = 10, idle = false, className = "" }: RgbSplitImageProps) {
  const [on, setOn] = useState(false);
  const active = on || idle;
  const layer = (blend: string, x: number, tint: string) => (
    <motion.div
      aria-hidden
      className="absolute inset-0"
      style={{ mixBlendMode: blend as never }}
      animate={active ? { x: [0, x, -x / 2, x / 3, 0], opacity: 1 } : { x: 0, opacity: 0 }}
      transition={active ? { duration: 0.6, repeat: Infinity, repeatDelay: idle && !on ? 1.2 : 0.1 } : { duration: 0.3 }}
    >
      <img src={src} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0" style={{ background: tint, mixBlendMode: "multiply" }} />
    </motion.div>
  );
  return (
    <div onPointerEnter={() => setOn(true)} onPointerLeave={() => setOn(false)} className={`relative isolate aspect-[3/4] w-full max-w-xs overflow-hidden rounded-[var(--twirl-radius,6px)] bg-black ${className}`}>
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      {layer("screen", amount, "#ff0040")}
      {layer("screen", -amount, "#00e5ff")}
      <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 h-6 bg-white/20 mix-blend-overlay" animate={active ? { top: ["0%", "100%"] } : { top: "-10%" }} transition={{ duration: 1.2, repeat: active ? Infinity : 0, ease: "linear" }} />
    </div>
  );
}
