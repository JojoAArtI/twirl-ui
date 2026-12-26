"use client";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";

export type GooeyTextProps = {
  text?: string;
  /** "view" plays once on screen, "mount" plays immediately, "scrub" follows the scroll position. */
  trigger?: "view" | "mount" | "scrub";
  /** Starting blur in em. Higher means the ink starts further from a readable shape. */
  blur?: number;
  /** Resting softness in em. 0 keeps the font's own corners, 0.05 looks like wet ink. */
  melt?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
  as?: "h1" | "h2" | "h3" | "p";
  /** Scroll container, for "scrub" inside an overflow element. */
  container?: RefObject<HTMLElement | null>;
  className?: string;
};

/** Threshold steepness that keeps edges smooth at this font size: small text needs a gentler ramp. */
function useThreshold(ref: RefObject<HTMLElement | null>, melt: number) {
  const [k, setK] = useState(12);
  useEffect(() => {
    const fit = () => ref.current && setK(Math.round(Math.min(22, Math.max(5, parseFloat(getComputedStyle(ref.current).fontSize) * melt * 4))));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [ref, melt]);
  return `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${k} ${-k * 0.45}`;
}

function ScrubWord({ word, i, total, progress, blur, melt }: { word: string; i: number; total: number; progress: MotionValue<number>; blur: number; melt: number }) {
  const start = (i / total) * 0.7;
  const filter = useTransform(progress, [start, start + 0.3], [`blur(${blur}em)`, `blur(${melt}em)`]);
  return <motion.span className="inline-block" style={{ filter }}>{word}</motion.span>;
}

/** Text that condenses out of a blur into solid ink. A blur feeds an alpha threshold, so letters grow and fuse like liquid. */
export function GooeyText({
  text = "Ink finds its shape",
  trigger = "view",
  blur = 0.35,
  melt = 0.025,
  duration = 1.4,
  stagger = 0.09,
  delay = 0,
  as = "h2",
  container,
  className = "",
}: GooeyTextProps) {
  const Tag = as;
  const ref = useRef<HTMLHeadingElement>(null);
  const id = `goo${useId().replace(/\W/g, "")}`;
  const reduced = useReducedMotion();
  const matrix = useThreshold(ref, melt);
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ["start 0.9", "end 0.5"] });
  const words = text.split(/\s+/).filter(Boolean);
  const from = { filter: `blur(${blur}em)` }, to = { filter: `blur(${melt}em)` };

  return (
    <Tag ref={ref} className={`relative font-extrabold leading-[1.02] tracking-[-0.03em] text-[var(--twirl-fg,#1a1a1a)] ${className || "text-center text-5xl md:text-7xl"}`}>
      <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feColorMatrix values={matrix} />
        </filter>
      </svg>
      <span className="sr-only">{text}</span>
      <span aria-hidden key={`${text}${trigger}${blur}${melt}${duration}${stagger}${delay}`}>
        {words.map((word, i) => (
          <span key={i}>
            <span className="inline-block" style={{ filter: `url(#${id})` }}>
              {reduced ? (
                <span className="inline-block" style={to}>{word}</span>
              ) : trigger === "scrub" ? (
                <ScrubWord word={word} i={i} total={words.length} progress={scrollYProgress} blur={blur} melt={melt} />
              ) : (
                <motion.span
                  className="inline-block"
                  initial={from}
                  {...(trigger === "mount" ? { animate: to } : { whileInView: to, viewport: { once: true, margin: "0px 0px -10% 0px" } })}
                  transition={{ duration, delay: delay + i * stagger, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              )}
            </span>{" "}
          </span>
        ))}
      </span>
    </Tag>
  );
}
