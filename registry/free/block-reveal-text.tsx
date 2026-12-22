"use client";
import { motion, useInView } from "motion/react";
import { useRef } from "react";

export type BlockRevealTextProps = {
  /** Lines separated by "|". */
  text?: string;
  /** First block color. */
  color?: string;
  /** Second block color. */
  color2?: string;
  /** Seconds between lines. */
  stagger?: number;
  className?: string;
};

/** Each line is wiped in by two colored blocks; the text appears as they pass. */
export function BlockRevealText({ text = "Ordinary is|the one thing|we refuse to make.", color = "#ff5a1f", color2 = "#111111", stagger = 0.12, className = "" }: BlockRevealTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  return (
    <div ref={ref} className={`text-5xl font-semibold leading-[1.05] tracking-tighter text-[var(--twirl-fg,#111)] md:text-7xl ${className}`}>
      {text.split("|").map((line, i) => (
        <div key={i} className="relative w-fit">
          <motion.span className="block" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: i * stagger + 0.5, duration: 0 }}>{line}</motion.span>
          {[color, color2].map((c, k) => (
            <motion.span
              key={k}
              aria-hidden
              className="absolute inset-0"
              style={{ background: c }}
              initial={{ clipPath: "inset(0 100% 0 0)" }}
              animate={inView ? { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)", "inset(0 0 0 100%)"] } : {}}
              transition={{ delay: i * stagger + k * 0.15, duration: 1, times: [0, 0.5, 1], ease: [0.76, 0, 0.24, 1] }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
