"use client";
import { motion } from "motion/react";

export type ImageTypeProps = {
  text?: string;
  image?: string;
  /** Background pans slowly. */
  pan?: boolean;
  /** Outline stroke behind the fill. */
  outline?: boolean;
  className?: string;
};

export function ImageType({ text = "MYTHOS", image = "/demo/13.webp", pan = true, outline = true, className = "" }: ImageTypeProps) {
  return (
    <section className={`relative grid h-[420px] w-full place-items-center overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`}>
      {outline && (
        <span aria-hidden className="absolute select-none font-black leading-none tracking-tighter text-transparent" style={{ fontSize: "clamp(80px, 20vw, 300px)", WebkitTextStroke: "1px var(--twirl-fg,#111)", transform: "translate(10px, 10px)", opacity: 0.25 }}>{text}</span>
      )}
      <motion.h2
        className="relative select-none bg-clip-text font-black leading-none tracking-tighter text-transparent"
        style={{ fontSize: "clamp(80px, 20vw, 300px)", backgroundImage: `url(${image})`, backgroundSize: "140% auto", WebkitBackgroundClip: "text" }}
        animate={pan ? { backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"] } : undefined}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      >
        {text}
      </motion.h2>
    </section>
  );
}
