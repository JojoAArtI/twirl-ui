"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

export type WordWindowProps = {
  word?: string;
  /** Where the window opens (letter index). */
  at?: number;
  images?: string[];
  /** ms per image. */
  interval?: number;
  /** Window width in em. */
  windowWidth?: number;
  className?: string;
};

const IMGS = ["/demo/22.webp", "/demo/02.webp", "/demo/24.webp", "/demo/13.webp"];

export function WordWindow({ word = "Aurela", at = 3, images = IMGS, interval = 700, windowWidth = 1.4, className = "" }: WordWindowProps) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images.length, interval]);
  return (
    <h2 className={`flex items-center text-7xl font-medium tracking-tight text-[var(--twirl-fg,#111)] md:text-9xl ${className}`} aria-label={word}>
      <span aria-hidden>{word.slice(0, at)}</span>
      <motion.span
        aria-hidden
        className="relative mx-[0.05em] inline-block h-[0.75em] overflow-hidden rounded-[0.06em]"
        initial={{ width: 0 }}
        animate={{ width: `${windowWidth}em` }}
        transition={{ duration: 1, delay: 0.4, ease: [0.76, 0, 0.24, 1] }}
      >
        {images.map((src, k) => (
          <motion.img key={k} src={src} alt="" className="absolute inset-0 h-full w-full object-cover" animate={{ opacity: k === i ? 1 : 0, scale: k === i ? 1 : 1.2 }} transition={{ duration: 0.5 }} />
        ))}
      </motion.span>
      <span aria-hidden>{word.slice(at)}</span>
    </h2>
  );
}
