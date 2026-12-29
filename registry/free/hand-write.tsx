"use client";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type HandWriteProps = {
  /** Letters, digits and + & ! ? . , ' - ♥. Capitals are written small. */
  text?: string;
  /** Pen width. */
  weight?: number;
  /** Writing speed, 1 is a calm hand. */
  speed?: number;
  /** Lean in degrees. */
  slant?: number;
  /** Finish with a stroke under the text. */
  underline?: boolean;
  /** Seconds before it writes again. 0 writes once. */
  repeat?: number;
  color?: string;
  className?: string;
};

// A pen alphabet: [width, strokes]. Baseline is 0, small letters reach -40, tall ones -78.
const PEN: Record<string, [number, string]> = {
  a: [38, "M31 -30C28 -40 18 -42 11 -36C1 -27 1 -4 12 -1C22 1 29 -14 31 -36C29 -20 28 -2 38 -2"],
  b: [36, "M7 -78C5 -50 4 -24 5 -4C7 -30 20 -42 29 -34C38 -24 30 0 16 0C10 0 6 -4 5 -10"],
  c: [31, "M29 -31C25 -42 12 -41 6 -28C0 -12 8 1 18 0C24 0 28 -4 32 -9"],
  d: [39, "M30 -28C26 -41 14 -42 7 -31C0 -18 3 0 14 0C25 0 31 -18 34 -78C32 -48 30 -10 39 -2"],
  e: [32, "M4 -18C16 -16 28 -21 28 -31C28 -41 16 -43 8 -32C0 -18 4 0 17 0C24 0 29 -4 33 -10"],
  f: [28, "M31 -66C29 -80 17 -80 14 -62C11 -40 10 -20 7 4M1 -36C9 -38 18 -39 27 -39"],
  g: [36, "M31 -30C28 -41 16 -42 9 -34C0 -24 2 -4 13 -2C23 -1 30 -16 32 -38C32 -10 32 14 24 26C17 36 4 32 4 22"],
  h: [38, "M7 -78C6 -50 5 -24 4 0C6 -20 18 -42 26 -36C33 -30 25 -10 29 -3C31 1 36 0 39 -4"],
  i: [15, "M8 -38C6 -24 4 -4 8 -1C10 0 13 -2 16 -5M11 -56L11.5 -54.5"],
  j: [17, "M11 -38C11 -10 12 14 5 26C0 33 -8 30 -9 24M14 -56L14.5 -54.5"],
  k: [35, "M7 -78C6 -50 5 -24 4 0M30 -39C22 -30 12 -22 6 -18C16 -20 22 -3 36 -2"],
  l: [16, "M9 -78C6 -50 3 -12 7 -3C9 1 14 -1 17 -5"],
  m: [55, "M6 -38C6 -24 5 -12 4 0C6 -18 17 -42 23 -36C28 -30 25 -12 24 0C26 -18 37 -42 43 -36C50 -29 43 -10 46 -3C48 1 53 0 56 -4"],
  n: [38, "M6 -38C6 -24 5 -12 4 0C6 -20 19 -42 26 -36C33 -30 25 -10 29 -3C31 1 36 0 39 -4"],
  o: [34, "M20 -39C8 -42 2 -28 3 -15C4 2 22 3 29 -13C34 -27 28 -40 17 -38"],
  p: [36, "M7 -38C7 -14 6 10 4 32M6 -20C10 -36 22 -43 30 -34C38 -23 29 0 16 0C10 0 7 -4 6 -9"],
  q: [38, "M31 -30C28 -41 16 -42 9 -34C0 -24 2 -4 13 -2C23 -1 30 -16 32 -38C31 -10 29 14 29 32C33 28 37 24 41 18"],
  r: [27, "M6 -38C7 -24 6 -12 5 0C6 -20 16 -42 28 -36"],
  s: [29, "M27 -33C21 -43 7 -42 7 -31C7 -20 27 -21 26 -9C25 3 8 3 2 -7"],
  t: [26, "M13 -64C11 -42 8 -14 11 -4C13 1 20 0 25 -6M1 -40C9 -42 18 -42 26 -43"],
  u: [38, "M6 -38C3 -20 3 0 14 0C24 0 29 -18 31 -38C29 -20 28 -2 39 -2"],
  v: [30, "M3 -38C7 -24 10 -10 14 -1C20 -12 25 -26 29 -39"],
  w: [47, "M3 -38C5 -22 8 -8 12 -1C18 -10 22 -20 25 -32C27 -18 29 -8 33 -1C39 -12 43 -26 45 -39"],
  x: [31, "M5 -37C13 -26 20 -10 30 -1M28 -38C20 -26 10 -12 2 0"],
  y: [35, "M6 -38C4 -20 6 -4 15 -4C24 -4 29 -20 31 -38C29 -10 26 16 18 27C11 36 1 30 3 20"],
  z: [32, "M5 -37C13 -39 22 -39 29 -38C21 -25 11 -12 3 -1C12 -3 21 -3 31 -2"],
  0: [35, "M20 -62C6 -64 2 -40 3 -26C4 -2 22 -2 29 -22C35 -42 30 -62 18 -61"], 1: [20, "M3 -50C7 -53 11 -57 13 -62C12 -40 10 -18 9 0"],
  2: [35, "M5 -50C9 -64 28 -65 28 -48C28 -32 12 -16 3 -2C12 -4 22 -3 32 -1"], 3: [33, "M5 -56C12 -65 28 -62 26 -48C25 -38 16 -34 11 -34C22 -34 30 -28 28 -16C26 2 8 2 2 -8"],
  4: [37, "M20 -62C14 -46 8 -32 3 -22C12 -20 24 -21 34 -22M26 -40C25 -26 24 -12 23 0"], 5: [33, "M29 -61C22 -60 15 -60 9 -60C8 -50 6 -42 6 -36C16 -42 29 -36 28 -20C27 0 10 4 2 -6"],
  6: [33, "M25 -62C10 -52 2 -30 4 -14C7 3 27 2 28 -14C29 -30 10 -32 5 -18"], 7: [32, "M3 -60C12 -61 22 -61 30 -60C22 -40 14 -20 10 0"],
  8: [33, "M26 -52C20 -66 5 -62 7 -48C9 -36 29 -32 28 -16C26 2 4 2 4 -14C5 -28 26 -36 26 -52"], 9: [33, "M27 -48C24 -62 8 -64 5 -50C3 -36 20 -30 27 -46C27 -30 26 -14 22 0"],
  "+": [32, "M16 -36C15 -26 15 -16 14 -6M2 -20C11 -21 20 -21 29 -22"], "-": [26, "M3 -20C9 -21 16 -21 23 -21"], "&": [40, "M36 0C24 -12 8 -36 12 -50C16 -60 28 -54 24 -43C20 -32 4 -26 5 -12C6 4 28 2 34 -20"],
  "!": [14, "M8 -74C7 -50 6 -34 6 -20M5 -3L5.5 -1.5"], "?": [30, "M4 -58C10 -74 28 -68 25 -52C23 -40 13 -36 13 -20M12 -3L12.5 -1.5"],
  ".": [12, "M5 -3L5.5 -1.5"], ",": [12, "M7 -4C7 2 5 6 2 10"], "'": [10, "M6 -74C6 -68 5 -64 4 -60"], "♥": [44, "M21 -4C6 -16 0 -26 4 -35C9 -44 20 -38 21 -28C23 -38 33 -44 38 -35C42 -25 34 -15 21 -4"],
};

/** Any text, written out by hand, stroke by stroke. No font needed. */
export function HandWrite({ text = "made by hand", weight = 5.5, speed = 1, slant = 10, underline = true, repeat = 3, color = "var(--twirl-fg,#1a1a1a)", className = "" }: HandWriteProps) {
  const { strokes, width, total } = useMemo(() => {
    let x = 0, t = 0.15;
    const out: { d: string; x: number; y: number; r: number; at: number; time: number }[] = [];
    const add = (d: string, dx: number, i: number) => {
      const time = (0.045 + 0.062 * (d.match(/C/g)?.length ?? 0)) / speed;
      out.push({ d, x: dx, y: Math.sin(i * 2.3) * 1.6, r: Math.sin(i * 4.1) * 1.8, at: t, time });
      t += time * 0.96 + 0.012 / speed;
    };
    [...text.toLowerCase()].forEach((c, i) => {
      const glyph = PEN[c];
      if (glyph) glyph[1].split(/(?=M)/).forEach((d) => add(d, x, i));
      else t += 0.05 / speed;
      x += glyph ? glyph[0] + 5 : 22;
    });
    if (underline) { t += 0.08 / speed; add(`M${x * 0.12} 24C${x * 0.4} 12 ${x * 0.75} 10 ${x} 14C${x * 0.8} 17 ${x * 0.6} 20 ${x * 0.46} 27`, 0, 0); }
    return { strokes: out, width: Math.max(x, 20), total: t };
  }, [text, speed, underline]);
  const ref = useRef<SVGSVGElement>(null), seen = useInView(ref, { amount: 0.4 }), reduced = useReducedMotion();
  const [take, setTake] = useState(0);
  useEffect(() => {
    if (!seen || !repeat || reduced) return;
    const t = setInterval(() => setTake((n) => n + 1), (total + repeat) * 1000);
    return () => clearInterval(t);
  }, [seen, repeat, total, reduced]);
  const lean = Math.tan((slant * Math.PI) / 180);
  return (
    <svg ref={ref} role="img" aria-label={text} viewBox={`${-14 - 36 * lean} -88 ${width + 24 + 120 * lean} 130`} className={`w-full overflow-visible ${className}`} style={{ maxWidth: width * 1.5, color }}>
      <g key={take} transform={`skewX(${-slant})`} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.r})`}>
            <motion.path d={s.d} initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={seen || reduced ? { pathLength: 1, opacity: 1 } : undefined} transition={{ pathLength: { delay: s.at, duration: s.time, ease: [0.4, 0.1, 0.5, 0.95] }, opacity: { delay: s.at, duration: 0.01 } }} />
          </g>
        ))}
      </g>
    </svg>
  );
}
