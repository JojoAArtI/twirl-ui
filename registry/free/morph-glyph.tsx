"use client";
import { animate, AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type MorphGlyphProps = {
  /** Lines split with |. A word that names a shape becomes that shape: circle, cross, arrow, heart, check, star, spark, bolt, drop. */
  lines?: string;
  /** Seconds per line. */
  interval?: number;
  /** One color for every shape. Leave empty to cycle the accents. */
  color?: string;
  className?: string;
};

const star = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 4.9 : 11; return `${(12 + Math.cos(a) * r).toFixed(2)} ${(12.6 + Math.sin(a) * r).toFixed(2)}`; });
const SHAPES: Record<string, string> = {
  circle: "M12 2A10 10 0 0 1 12 22A10 10 0 0 1 12 2Z",
  cross: "M5 2.5L12 9.3L19 2.5L21.5 5L14.7 12L21.5 19L19 21.5L12 14.7L5 21.5L2.5 19L9.3 12L2.5 5Z",
  arrow: "M13 3.5L21.5 12L13 20.5L10.5 18L14.8 13.8L2.5 13.8L2.5 10.2L14.8 10.2L10.5 6Z",
  heart: "M12 5.6C13 3.8 14.8 2.6 17 2.6C20 2.6 22.5 4.8 22.5 8C22.5 12 20 15.5 12 21.5C4 15.5 1.5 12 1.5 8C1.5 4.8 4 2.6 7 2.6C9.2 2.6 11 3.8 12 5.6Z",
  check: "M9.3 20L2 12.7L4.7 10L9.3 14.6L19.3 4.6L22 7.3Z",
  star: `M${star.join("L")}Z`,
  spark: "M12 1.5C13 8.5 15.5 11 22.5 12C15.5 13 13 15.5 12 22.5C11 15.5 8.5 13 1.5 12C8.5 11 11 8.5 12 1.5Z",
  bolt: "M13.5 1.5L13 9.5L20.5 9.5L9.5 22.5L10.8 14L3.5 14Z",
  drop: "M12 1.5C16 7.5 19.5 11 19.5 15A7.5 7.5 0 0 1 4.5 15C4.5 11 8 7.5 12 1.5Z",
};
const TONES = ["var(--twirl-accent,#ff5a1f)", "var(--twirl-accent-2,#2440ff)", "var(--twirl-accent-3,#1f7a52)"];

const N = 120, cache = new Map<string, number[]>();
/** The outline as evenly spaced points, always clockwise, so any two shapes can blend. */
function points(name: string) {
  let p = cache.get(name);
  if (p) return p;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", SHAPES[name]);
  const len = path.getTotalLength(), at = Array.from({ length: N }, (_, i) => path.getPointAtLength((i / N) * len));
  if (at.reduce((s, a, i) => { const b = at[(i + 1) % N]; return s + a.x * b.y - b.x * a.y; }, 0) < 0) at.reverse();
  p = at.flatMap((a) => [a.x, a.y]);
  cache.set(name, p);
  return p;
}
/** Start the target where its points travel least, or the shape turns inside out on the way. */
function align(to: number[], from: number[]) {
  let best = 0, low = Infinity;
  for (let s = 0; s < N; s += 2) {
    let d = 0;
    for (let i = 0; i < N * 2; i += 6) d += (to[(i + s * 2) % (N * 2)] - from[i]) ** 2 + (to[(i + 1 + s * 2) % (N * 2)] - from[i + 1]) ** 2;
    if (d < low) { low = d; best = s; }
  }
  return from.map((_, i) => to[(i + best * 2) % (N * 2)]);
}

function Glyph({ name, color, still }: { name: string; color: string; still: boolean }) {
  const path = useRef<SVGPathElement>(null), now = useRef<number[] | null>(null);
  const [first] = useState(SHAPES[name]);
  useEffect(() => {
    const from = now.current ?? points(name), to = align(points(name), from);
    const paint = (k: number) => {
      const p = (now.current = from.map((v, i) => v + (to[i] - v) * k));
      let d = "";
      for (let i = 0; i < p.length; i += 2) d += `${i ? "L" : "M"}${p[i].toFixed(2)} ${p[i + 1].toFixed(2)}`;
      path.current?.setAttribute("d", `${d}Z`);
    };
    if (still) return paint(1);
    const run = animate(0, 1, { type: "spring", stiffness: 190, damping: 17, onUpdate: paint });
    return () => run.stop();
  }, [name, still]);
  return (
    <motion.svg key="glyph" viewBox="0 0 24 24" className="h-[.86em] w-[.86em] overflow-visible" animate={{ color, rotate: still ? 0 : [0, -14, 0], scale: still ? 1 : [1, 0.72, 1] }} transition={{ duration: 0.55, ease: [0.3, 0, 0.2, 1] }} >
      <path ref={path} d={first} fill="currentColor" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </motion.svg>
  );
}

/** A sentence with a shape in the middle that melts into the next one while the words change around it. */
export function MorphGlyph({ lines = "Never cross settle|Go arrow faster|We heart motion|Ideas bolt land|Always spark new", interval = 2, color = "", className = "" }: MorphGlyphProps) {
  const list = useMemo(() => lines.split("|").map((l) => {
    const w = l.trim().split(/\s+/), i = w.findIndex((x) => x.toLowerCase() in SHAPES);
    return i < 0 ? { before: l.trim(), shape: "circle", after: "" } : { before: w.slice(0, i).join(" "), shape: w[i].toLowerCase(), after: w.slice(i + 1).join(" ") };
  }), [lines]);
  const ref = useRef<HTMLParagraphElement>(null), seen = useInView(ref), still = !!useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen || list.length < 2) return;
    const t = setInterval(() => setN((v) => v + 1), interval * 1000);
    return () => clearInterval(t);
  }, [seen, list, interval]);
  const at = n % list.length, { before, shape, after } = list[at];
  const side = (text: string, dir: number) => (
    <motion.span layout={still ? false : "position"} className="relative inline-grid whitespace-nowrap">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={`${n}${text}`} initial={still ? false : { opacity: 0, x: dir * 60, y: 46, rotate: dir * 12, filter: "blur(9px)" }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0, filter: "blur(0px)" }} exit={still ? undefined : { opacity: 0, y: -52, filter: "blur(7px)", transition: { duration: 0.24, ease: "easeIn" } }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: dir > 0 ? 0.08 : 0 }}>{text}</motion.span>
      </AnimatePresence>
    </motion.span>
  );
  return (
    <p ref={ref} className={`flex w-full items-center justify-center gap-[.22em] text-4xl font-extrabold leading-[1.15] tracking-[-0.045em] text-[var(--twirl-fg,#1a1a1a)] md:text-7xl ${className}`}>
      <span className="sr-only">{list.map((l) => `${l.before} ${l.shape} ${l.after}`).join(". ")}</span>
      <span aria-hidden className="contents">
        {before && side(before, -1)}
        <motion.span layout={still ? false : "position"} transition={{ type: "spring", stiffness: 260, damping: 22 }}><Glyph name={shape} color={color || TONES[at % 3]} still={still} /></motion.span>
        {after && side(after, 1)}
      </span>
    </p>
  );
}
