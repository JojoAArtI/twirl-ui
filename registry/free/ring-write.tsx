"use client";
import { useInView } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

export type RingWriteProps = {
  /** Repeats around every ring. Punctuation takes the accent color. */
  text?: string;
  rings?: number;
  /** Seconds to write one ring. */
  duration?: number;
  /** Seconds per turn of the outer ring. 0 stands still. */
  spin?: number;
  color?: string;
  /** Sits in the middle. A running clock by default. */
  children?: React.ReactNode;
  className?: string;
};

const SIZE = 640, C = SIZE / 2;

function Clock() {
  return (
    <svg viewBox="-50 -50 100 100" className="h-full w-full text-[var(--twirl-fg,#1a1a1a)]" fill="none" stroke="currentColor" strokeLinecap="round">
      <circle r="48" strokeWidth="1.5" />
      <path d="M0 0V-24" strokeWidth="4" className="animate-[twirl-spin_72s_linear_infinite]" />
      <path d="M0 0V-38" strokeWidth="3" className="animate-[twirl-spin_6s_linear_infinite]" />
      <circle r="3" fill="var(--twirl-accent,#ff5a1f)" stroke="none" />
    </svg>
  );
}

/** Circles of type that write themselves around the middle, heavy on the outside and light within. */
export function RingWrite({ text = "again and again. ", rings = 3, duration = 1.5, spin = 60, color = "var(--twirl-accent,#ff5a1f)", children, className = "" }: RingWriteProps) {
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref, { once: true, amount: 0.3 });
  const id = useId().replace(/\W/g, "");
  const [set, setSet] = useState<{ c: string; a: number }[][]>([]);
  const phrase = /\s$/.test(text) ? text : `${text} `;
  const ring = (i: number) => { const f = rings > 1 ? i / (rings - 1) : 0; return { r: C - 34 - i * (rings > 3 ? 190 / rings : 62), size: 54 - f * 14, weight: Math.round(800 - f * 450) }; };

  // Real letter widths, or an i would take as much room as an m.
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (!live) return;
      const g = document.createElement("canvas").getContext("2d")!, family = getComputedStyle(ref.current!).fontFamily;
      setSet(Array.from({ length: rings }, (_, i) => {
        const { r, size, weight } = ring(i);
        g.font = `${weight} ${size}px ${family}`;
        const widths = [...phrase].map((c) => g.measureText(c).width * 0.96), once = widths.reduce((a, b) => a + b, 0);
        const times = Math.max(1, Math.round((2 * Math.PI * r) / once)), out: { c: string; a: number }[] = [];
        let x = 0;
        for (let k = 0; k < times; k++) [...phrase].forEach((c, n) => { out.push({ c, a: ((x + widths[n] / 2) / (once * times)) * 360 }); x += widths[n]; });
        return out.filter((l) => l.c.trim());
      }));
    });
    return () => { live = false; };
  }, [phrase, rings]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref} role="img" aria-label={text.trim()} className={`relative aspect-square w-full max-w-[460px] ${className}`}>
      <style>{`
.rw${id} g{transform-origin:${C}px ${C}px}
.rw${id} .in{animation:rw-in${id} ${duration * 1.5}s cubic-bezier(.16,1,.3,1) both}
.rw${id} text{transform-box:fill-box;transform-origin:center;animation:rw-pop${id} .42s cubic-bezier(.2,1.3,.4,1) both}
@keyframes rw-in${id}{from{transform:scale(1.55) rotate(-50deg)}}
@keyframes rw-pop${id}{from{opacity:0;transform:scale(.2) translateY(60%)}}
@keyframes rw-turn${id}{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.rw${id} *{animation:none!important}}`}</style>
      {seen && (
        <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className={`rw${id} absolute inset-0 h-full w-full overflow-visible`} fill="var(--twirl-fg,#1a1a1a)">
          {set.map((letters, i) => {
            const { r, size, weight } = ring(i), wait = i * duration * 0.4;
            return (
              <g key={i} style={spin ? { animation: `rw-turn${id} ${spin * (1 + i * 0.35)}s linear infinite ${i % 2 ? "reverse" : ""}` } : undefined}>
                <g className="in" style={{ animationDelay: `${wait}s` }}>
                  {letters.map((l, n) => (
                    <g key={n} transform={`rotate(${l.a} ${C} ${C})`} style={{ transformOrigin: "0 0" }}>
                      <text x={C} y={C - r + size * 0.35} textAnchor="middle" fontSize={size} fontWeight={weight} fill={/[\p{L}\p{N}]/u.test(l.c) ? undefined : color} style={{ animationDelay: `${wait + (n / letters.length) * duration}s` }}>{l.c}</text>
                    </g>
                  ))}
                </g>
              </g>
            );
          })}
        </svg>
      )}
      <div className="absolute inset-0 m-auto aspect-square" style={{ width: `${Math.max(12, ((ring(rings - 1).r - 52) / C) * 88)}%` }}>{children ?? <Clock />}</div>
    </div>
  );
}
