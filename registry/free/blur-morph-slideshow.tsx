"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

export type BlurMorphSlideshowProps = {
  images?: string[];
  /** Seconds per slide. */
  interval?: number;
  /** Max blur during the morph in px. */
  blur?: number;
  caption?: boolean;
  className?: string;
};

const IMGS = ["/demo/16.webp", "/demo/05.webp", "/demo/04.webp", "/demo/07.webp"];

export function BlurMorphSlideshow({ images = IMGS, interval = 2.4, blur = 24, caption = true, className = "" }: BlurMorphSlideshowProps) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % images.length), interval * 1000); return () => clearInterval(t); }, [images.length, interval]);
  return (
    <section className={`relative h-[560px] w-full overflow-hidden bg-[var(--twirl-ink,#111)] ${className}`}>
      <AnimatePresence initial={false}>
        <motion.img
          key={i}
          src={images[i]}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0, scale: 1.15, filter: `blur(${blur}px)` }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.95, filter: `blur(${blur}px)` }}
          transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
        />
      </AnimatePresence>
      {caption && (
        <div className="absolute inset-x-0 bottom-0 flex justify-between p-6 font-mono text-xs uppercase tracking-widest text-white mix-blend-difference">
          <span>Portrait series</span>
          <span>{String(i + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</span>
        </div>
      )}
    </section>
  );
}
