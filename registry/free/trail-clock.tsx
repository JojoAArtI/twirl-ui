"use client";
import { useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type TrailClockProps = {
  /** An IANA zone such as "Asia/Tokyo". Local time by default. */
  timeZone?: string;
  label?: string;
  numerals?: boolean;
  /** Length of the smear behind moving hands. */
  trail?: number;
  /** Winds itself every so many seconds. 0 waits for a click. */
  windEvery?: number;
  color?: string;
  className?: string;
};

const GHOSTS = 16, HANDS = [{ len: 24, w: 3.4 }, { len: 36, w: 2.6 }, { len: 40, w: 0.9 }];
const f = (n: number) => n.toFixed(3);

/** An analog clock with the real time. Click to wind it: the hands race round, smear, and settle back on now. */
export function TrailClock({ timeZone, label = "", numerals = true, trail = 1, windEvery = 5, color = "var(--twirl-accent,#ff5a1f)", className = "" }: TrailClockProps) {
  const ref = useRef<HTMLButtonElement>(null), seen = useInView(ref), reduced = useReducedMotion();
  const hands = useRef<(SVGGElement | null)[]>([]), prev = useRef([0, 0, 0]), extra = useRef({ from: 0, t: 1 });
  const [text, setText] = useState("");
  const zone = useMemo(() => new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }), [timeZone]);
  const parts = useRef({ at: 0, base: 0 });

  const wind = () => { if (extra.current.t >= 1) extra.current = { from: performance.now(), t: 0 }; };
  useEffect(() => {
    if (!windEvery || !seen || reduced) return;
    const first = setTimeout(wind, 500), t = setInterval(wind, windEvery * 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [windEvery, seen, reduced]);

  useAnimationFrame(() => {
    if (!seen) return;
    const now = Date.now(), p = parts.current;
    if (now - p.at > 1000 || !p.at) {
      const [h, m, s] = zone.format(now).split(":").map(Number);
      p.at = now; p.base = h * 3600 + m * 60 + s + (now % 1000) / 1000;
      setText(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
    const sec = p.base + (now - p.at) / 1000, w = extra.current;
    let lap = 0;
    if (w.t < 1) {
      w.t = Math.min(1, (performance.now() - w.from) / 2300);
      // Ease out past the mark, then drop back on it.
      const u = 1 - w.t;
      lap = 1 - u ** 3.2 * Math.cos(w.t * 4.2);
    }
    [sec / 120 + lap * 360, sec / 10 + lap * 1080, sec * 6 + lap * 1440].forEach((a, i) => {
      const g = hands.current[i], d = Math.max(-34, Math.min(34, a - prev.current[i]));
      const jump = Math.abs(a - prev.current[i]) > 200;
      prev.current[i] = a;
      if (!g) return;
      const back = jump || reduced ? 0 : d * 0.34 * trail;
      for (let k = 0; k < GHOSTS; k++) {
        const line = g.children[k] as SVGLineElement;
        line.setAttribute("transform", `rotate(${f(a - back * (k / GHOSTS) * 7)})`);
        line.style.opacity = k ? String(Math.abs(back) < 0.15 ? 0 : 0.26 * (1 - k / GHOSTS)) : "1";
      }
    });
  });

  return (
    <button ref={ref} type="button" onClick={wind} aria-label={`${label ? `${label}, ` : ""}${text || "clock"}. Wind the clock`} className={`grid w-full max-w-[340px] justify-items-center gap-4 rounded-full text-[var(--twirl-fg,#1a1a1a)] ${className}`}>
      <svg aria-hidden viewBox="-54 -54 108 108" className="w-full">
        <circle r="52" fill="var(--twirl-bg,#f6f6f6)" stroke="currentColor" strokeWidth="1.4" />
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M0 -48V${i % 5 ? -46 : -43.5}`} stroke="currentColor" strokeWidth={i % 5 ? 0.5 : 1.1} opacity={i % 5 ? 0.45 : 1} transform={`rotate(${i * 6})`} />)}
        {numerals && Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <text key={i} x={f(Math.sin(a) * 36.5)} y={f(-Math.cos(a) * 36.5 + 2.6)} textAnchor="middle" fontSize="7.4" fontWeight="600" fill="currentColor">{i + 1}</text>; })}
        {HANDS.map(({ len, w }, h) => (
          <g key={h} ref={(el) => { hands.current[h] = el; }} stroke={h === 2 ? color : "currentColor"} strokeWidth={w} strokeLinecap="round">
            {Array.from({ length: GHOSTS }, (_, k) => <line key={k} y1={h === 2 ? 8 : 0} y2={-len} transform={`rotate(${[305, 60, 210][h]})`} opacity={k ? 0 : 1} />)}
          </g>
        ))}
        <circle r="2.4" fill={color} /><circle r=".8" fill="var(--twirl-bg,#f6f6f6)" />
      </svg>
      {label && <span className="text-lg font-bold tracking-[-0.02em]">{label} <span className="font-normal tabular-nums text-[var(--twirl-muted,#666)]">{text}</span></span>}
    </button>
  );
}
