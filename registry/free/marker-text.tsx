"use client";
import { motion, useInView } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

type Mark = "underline" | "circle" | "highlight" | "strike" | "box" | "scribble";

export type MarkerTextProps = {
  /** Wrap the words to mark in [square brackets]. */
  text?: string;
  /** One mark for all, or one per bracket in order. */
  mark?: Mark | Mark[];
  color?: string;
  /** Pen width in px. */
  weight?: number;
  /** Seconds per mark. */
  duration?: number;
  /** How shaky the hand is, 0-3. */
  wobble?: number;
  className?: string;
};

/** A hand-drawn path around a w × h box. The seed keeps the same word drawn the same way. */
function draw(mark: Mark, w: number, h: number, wobble: number, seed: number) {
  let s = seed * 9301 + 49297;
  const j = (n = 1) => { s = (s * 9301 + 49297) % 233280; return (s / 233280 - 0.5) * 2 * wobble * n; };
  const line = (x1: number, y1: number, x2: number, y2: number) => `M${x1 + j(2)} ${y1 + j(2)} C${x1 + (x2 - x1) * 0.3} ${y1 + (y2 - y1) * 0.3 + j(4)} ${x1 + (x2 - x1) * 0.7} ${y1 + (y2 - y1) * 0.7 + j(4)} ${x2 + j(2)} ${y2 + j(2)}`;
  switch (mark) {
    case "underline": return `${line(-2, h * 0.94, w + 4, h * 0.92)} ${line(w * 0.96, h * 1.02, w * 0.12, h * 1.04)}`;
    case "strike": return line(-4, h * 0.56, w + 4, h * 0.52);
    case "highlight": return line(0, h * 0.54, w, h * 0.54);
    case "box": return [line(-6, 0, w + 6, 0), line(w + 6, 0, w + 6, h), line(w + 6, h, -6, h), line(-6, h, -6, 0)].join(" ");
    case "scribble": {
      const n = Math.max(4, Math.round(w / 18));
      return Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${(w * i) / n + j(3)} ${i % 2 ? h * 0.12 + j(3) : h * 0.92 + j(3)}`).join(" ");
    }
    case "circle": {
      const rx = w / 2 + Math.max(10, w * 0.07), ry = h / 2 + h * 0.06, steps = 14;
      const pts = Array.from({ length: steps + 3 }, (_, i) => {
        const a = -2.2 + (i / steps) * Math.PI * 2, k = 1 + i * 0.004;
        return [w / 2 + Math.cos(a) * rx * k + j(1.6), h / 2 + Math.sin(a) * ry * k + j(1.6)];
      });
      return pts.slice(1, -1).reduce((d, p, i) => `${d} Q${p[0]} ${p[1]} ${(p[0] + pts[i + 2][0]) / 2} ${(p[1] + pts[i + 2][1]) / 2}`, `M${(pts[0][0] + pts[1][0]) / 2} ${(pts[0][1] + pts[1][1]) / 2}`);
    }
  }
}

function Marked({ children, mark, i, color, weight, duration, wobble, go }: { children: string; mark: Mark; i: number; color: string; weight: number; duration: number; wobble: number; go: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!, read = () => setBox([el.offsetWidth, el.offsetHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const d = useMemo(() => box && draw(mark, box[0], box[1], wobble, i + 1 + children.length), [box, mark, wobble, i, children]);
  const wide = mark === "highlight";
  return (
    <span ref={ref} className="relative isolate inline-block whitespace-nowrap" style={wide && go ? { color: "var(--twirl-ink,#1a1a1a)", transition: `color ${duration}s ${0.25 + i * duration * 0.8}s` } : undefined}>
      {d && box && (
        <svg aria-hidden width={box[0]} height={box[1]} className="pointer-events-none absolute left-0 top-0 overflow-visible" style={{ zIndex: wide ? -1 : 1 }}>
          <motion.path
            key={`${mark}-${duration}`}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={wide ? box[1] * 0.72 : weight}
            strokeLinecap={wide ? "butt" : "round"}
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={go ? { pathLength: 1, opacity: 1 } : {}}
            transition={{ pathLength: { duration, delay: 0.25 + i * duration * 0.8, ease: [0.6, 0, 0.3, 1] }, opacity: { duration: 0.01, delay: 0.25 + i * duration * 0.8 } }}
          />
        </svg>
      )}
      {children}
    </span>
  );
}

const MIX: Mark[] = ["circle", "highlight", "underline"];

export function MarkerText({ text = "We [draw] on the page to say [this part] actually [matters]", mark = MIX, color = "var(--twirl-accent,#ff5a1f)", weight = 5, duration = 0.7, wobble = 1, className = "" }: MarkerTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const go = useInView(ref, { once: true, amount: 0.4 });
  let n = -1;
  return (
    <p ref={ref} className={`max-w-[14em] text-center text-5xl font-extrabold leading-[1.25] tracking-[-0.03em] text-[var(--twirl-fg,#1a1a1a)] md:text-7xl ${className}`}>
      {text.split(/(\[[^\]]+\])/).map((part, k) => {
        if (!part.startsWith("[") || !part.endsWith("]")) return part;
        n++;
        return <Marked key={k} i={n} mark={Array.isArray(mark) ? mark[n % mark.length] : mark} {...{ color, weight, duration, wobble, go }}>{part.slice(1, -1)}</Marked>;
      })}
    </p>
  );
}
