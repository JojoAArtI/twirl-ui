"use client";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type RefObject } from "react";

export type ScrollHighlightTextProps = {
  text?: string;
  /** Opacity of words not reached yet. */
  dim?: number;
  /** Reached words get the accent color instead of full ink. */
  accent?: boolean;
  container?: RefObject<HTMLElement | null>;
  className?: string;
};

function Word({ w, p, range, dim, accent }: { w: string; p: MotionValue<number>; range: [number, number]; dim: number; accent: boolean }) {
  const opacity = useTransform(p, range, [dim, 1]);
  const color = useTransform(p, range, ["var(--twirl-fg,#111)", accent ? "var(--twirl-accent,#ff5a1f)" : "var(--twirl-fg,#111)"]);
  return <motion.span style={{ opacity, color }} className="inline-block whitespace-pre">{w + " "}</motion.span>;
}

export function ScrollHighlightText({
  text = "We build interfaces that feel alive. Every hover, every scroll, every transition is a small promise that someone cared about the details.",
  dim = 0.15,
  accent = false,
  container,
  className = "",
}: ScrollHighlightTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ["start 0.85", "end 0.35"] });
  const words = text.split(" ");
  return (
    <p ref={ref} aria-label={text} className={`mx-auto max-w-4xl px-6 py-24 text-4xl font-medium leading-[1.15] tracking-tight md:text-6xl ${className}`}>
      {words.map((w, i) => <Word key={i} w={w} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} dim={dim} accent={accent} />)}
    </p>
  );
}
