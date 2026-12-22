"use client";
import { motion, type Variants } from "motion/react";

export type TextRevealProps = {
  text?: string;
  /** Split by word or letter. */
  by?: "word" | "letter";
  effect?: "fade" | "blur" | "slide" | "rise";
  /** Seconds between pieces. */
  stagger?: number;
  /** Animate when scrolled into view instead of on mount. */
  inView?: boolean;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
};

const effects: Record<NonNullable<TextRevealProps["effect"]>, Variants> = {
  fade: { hidden: { opacity: 0 }, show: { opacity: 1 } },
  blur: { hidden: { opacity: 0, filter: "blur(12px)" }, show: { opacity: 1, filter: "blur(0px)" } },
  slide: { hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } },
  rise: { hidden: { opacity: 0, y: "100%" }, show: { opacity: 1, y: "0%" } },
};

export function TextReveal({
  text = "Every pixel earns its motion.",
  by = "word",
  effect = "blur",
  stagger = 0.06,
  inView = false,
  as = "h2",
  className = "",
}: TextRevealProps) {
  const Tag = motion[as];
  const parts = by === "word" ? text.split(" ") : Array.from(text);
  const trigger = inView ? { whileInView: "show", viewport: { once: true, amount: 0.5 } } : { animate: "show" };
  return (
    <Tag
      key={`${text}-${by}-${effect}`}
      aria-label={text}
      initial="hidden"
      {...trigger}
      transition={{ staggerChildren: stagger }}
      className={`text-4xl font-semibold tracking-tight text-[var(--twirl-fg,#111)] md:text-6xl ${className}`}
    >
      {parts.map((p, i) => (
        <span key={i} aria-hidden className={`inline-block ${effect === "rise" ? "overflow-hidden align-bottom" : ""}`}>
          <motion.span
            className="inline-block whitespace-pre"
            variants={effects[effect]}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {p}
            {by === "word" && i < parts.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
