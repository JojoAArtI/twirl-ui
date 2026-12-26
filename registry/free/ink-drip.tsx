"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useId, useRef, type RefObject } from "react";

export type InkDripProps = {
  /** Image the ink runs over. */
  src?: string;
  alt?: string;
  /** Ink color. Match it to the section above. */
  color?: string;
  /** Number of drips across the width. */
  drips?: number;
  /** Longest drip in px. */
  length?: number;
  /** Any CSS height. */
  height?: string;
  /** Scroll container, for use inside an overflow element. */
  container?: RefObject<HTMLElement | null>;
  className?: string;
  children?: React.ReactNode;
};

// Fixed pseudo-random so server and client agree.
const rand = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function Drip({ i, count, length, progress, color }: { i: number; count: number; length: number; progress: MotionValue<number>; color: string }) {
  const w = 100 / count;
  const reach = length * (0.15 + 0.85 * rand(i + 1));
  const y = useTransform(progress, [0, 1], [-length, -length + reach]);
  return <motion.span className="absolute top-10 rounded-full" style={{ y, left: `${i * w + w * 0.12 * rand(i + 40)}%`, width: `${w * (0.55 + 0.35 * rand(i + 80))}%`, height: length, background: color }} />;
}

/** The section above melts over an image. Drips stretch as you scroll and fuse where they meet. */
export function InkDrip({ src = "/demo/21.webp", alt = "", color = "var(--twirl-bg,#f6f6f6)", drips = 18, length = 260, height = "100svh", container, className = "", children }: InkDripProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `drip${useId().replace(/\W/g, "")}`;
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ["start end", "end start"] });
  const run = useSpring(useTransform(scrollYProgress, [0.05, 0.6], reduced ? [0.6, 0.6] : [0, 1]), { stiffness: 60, damping: 18 });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ["0%", "0%"] : ["-8%", "8%"]);
  return (
    <div ref={ref} className={`relative w-full overflow-hidden ${className}`} style={{ height }}>
      <motion.img src={src} alt={alt} className="absolute inset-x-0 -top-[10%] h-[120%] w-full max-w-none object-cover" style={{ y }} />
      <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="9" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11" result="goo" />
          {/* Repaint flat: the steep threshold can shift light colors. */}
          <feFlood style={{ floodColor: color }} />
          <feComposite in2="goo" operator="in" />
        </filter>
      </svg>
      {/* Bleeds past the edges so the blur never thins the ink at the borders. */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-10 -top-10" style={{ height: length + 80, filter: `url(#${id})` }}>
        <span className="absolute inset-x-0 top-0 h-12" style={{ background: color }} />
        {Array.from({ length: drips }, (_, i) => <Drip key={i} i={i} count={drips} length={length} progress={run} color={color} />)}
      </div>
      {children && <div className="relative h-full">{children}</div>}
    </div>
  );
}
