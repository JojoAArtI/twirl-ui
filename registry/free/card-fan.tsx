"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export type CardFanProps = {
  images?: string[];
  left?: string;
  right?: string;
  /** Seconds before the stack fans out. */
  delay?: number;
  /** Fan spread in degrees. */
  spread?: number;
  className?: string;
};

const IMGS = ["/demo/21.webp", "/demo/12.webp", "/demo/16.webp", "/demo/04.webp", "/demo/10.webp"];

export function CardFan({ images = IMGS, left = "In a future", right = "not too distant", delay = 1.6, spread = 14, className = "" }: CardFanProps) {
  const [top, setTop] = useState(0);
  const [fanned, setFanned] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setTop((n) => (n + 1) % images.length), 350);
    const f = setTimeout(() => { clearInterval(t); setFanned(true); }, delay * 1000);
    return () => { clearInterval(t); clearTimeout(f); };
  }, [delay, images.length]);
  const mid = (images.length - 1) / 2;
  return (
    <section onPointerEnter={() => setFanned((f) => !f)} className={`relative grid h-[480px] w-full place-items-center overflow-hidden bg-[var(--twirl-bg,#f1eee6)] ${className}`}>
      <motion.span className="absolute left-[12%] text-sm text-[var(--twirl-fg,#111)]" animate={{ x: fanned ? -40 : 0, opacity: fanned ? 0 : 1 }}>{left}</motion.span>
      <motion.span className="absolute right-[12%] text-sm text-[var(--twirl-fg,#111)]" animate={{ x: fanned ? 40 : 0, opacity: fanned ? 0 : 1 }}>{right}</motion.span>
      <div className="relative h-[180px] w-[130px]">
        {images.map((src, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 origin-bottom overflow-hidden rounded-[3px] shadow-2xl ring-1 ring-black/10"
            animate={fanned ? { rotate: (i - mid) * spread, x: (i - mid) * 70, y: Math.abs(i - mid) * 14, zIndex: i } : { rotate: 0, x: 0, y: 0, zIndex: i === top ? 10 : i }}
            transition={{ type: "spring", stiffness: 160, damping: 18 }}
          >
            <img src={src} alt="" className="h-full w-full object-cover" />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
