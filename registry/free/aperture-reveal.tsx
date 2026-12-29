"use client";
import { animate, useInView, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

export type ApertureRevealProps = {
  src?: string;
  alt?: string;
  /** What opens it. */
  trigger?: "hover" | "click" | "view" | "loop";
  /** Number of metal blades. */
  blades?: number;
  /** How far it opens, 0-1. */
  open?: number;
  /** Seconds. */
  duration?: number;
  /** Engraved on the rim. */
  label?: string;
  /** Anything instead of the picture. */
  children?: React.ReactNode;
  className?: string;
};

const STOPS = ["16", "11", "8", "5.6", "4", "2.8", "2", "1.4"];
// Same digits on server and client.
const f = (n: number) => n.toFixed(2);

function polygons(n: number, a: number, turn: number) {
  const at = (i: number) => { const t = turn + (i / n) * Math.PI * 2; return [Math.cos(t) * a, Math.sin(t) * a]; };
  return Array.from({ length: n }, (_, i) => {
    // Each blade starts at one corner of the hole and runs past the next edge to the rim.
    const ray = (k: number) => { const [x, y] = at(k), t = turn + ((k - 0.5) / n) * Math.PI * 2 + Math.PI / 2; return [x + Math.cos(t) * 260, y + Math.sin(t) * 260]; };
    return [at(i), at(i + 1), ray(i + 1), ray(i)].map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
  });
}

/** A camera iris. The blades twist apart and the picture comes through. */
export function ApertureReveal({ src = "/demo/08.webp", alt = "", trigger = "loop", blades = 8, open = 1, duration = 1.1, label = "twirl optics / 50 mm / ", children, className = "" }: ApertureRevealProps) {
  const id = `iris${useId().replace(/\W/g, "")}`;
  const ref = useRef<HTMLButtonElement>(null), group = useRef<SVGGElement>(null), inner = useRef<HTMLSpanElement>(null), stop = useRef<SVGTextElement>(null);
  const seen = useInView(ref, { amount: 0.5 }), reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const p = useMotionValue(0);

  const paint = (v: number) => {
    polygons(blades, v * 104, v * 1.5).forEach((d, i) => group.current?.children[i]?.setAttribute("points", d));
    if (inner.current) inner.current.style.transform = `scale(${1.35 - 0.35 * v}) rotate(${(1 - v) * -14}deg)`;
    if (stop.current) stop.current.textContent = `f/${STOPS[Math.max(0, Math.min(STOPS.length - 1, Math.round(v * (STOPS.length - 1))))]}`;
  };
  useMotionValueEvent(p, "change", paint);
  useEffect(() => { paint(p.get()); });
  useEffect(() => {
    const run = animate(p, on ? open : 0, reduced ? { duration: 0 } : { duration, ease: [0.7, 0, 0.15, 1] });
    return () => run.stop();
  }, [on, open, duration, reduced, p]);
  useEffect(() => {
    if (trigger === "view") setOn(seen);
    if (trigger !== "loop" || !seen) return;
    const first = setTimeout(() => setOn(true), 350), t = setInterval(() => setOn((v) => !v), (duration + 1.7) * 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [trigger, seen, duration]);

  const hover = trigger === "hover";
  return (
    <button
      ref={ref} type="button" aria-pressed={on} aria-label={on ? "Close the aperture" : "Open the aperture"}
      onClick={() => { if (!hover) setOn((v) => !v); }}
      onPointerEnter={(e) => { if (hover && e.pointerType === "mouse") setOn(true); }} onPointerLeave={(e) => { if (hover && e.pointerType === "mouse") setOn(false); }}
      onPointerUp={(e) => { if (hover && e.pointerType !== "mouse") setOn((v) => !v); }}
      onFocus={() => { if (hover) setOn(true); }} onBlur={() => { if (hover) setOn(false); }}
      className={`relative block aspect-square w-full max-w-[400px] rounded-full bg-[#111114] ${className}`}
      style={{ boxShadow: "0 24px 50px -18px rgba(0,0,0,.55), inset 0 0 0 2px #3c3c44, inset 0 2px 3px 2px #77777f" }}
    >
      <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full text-[#c9c9d2]">
        <path id={`${id}r`} d="M0 0m0 -86.5a86.5 86.5 0 1 1 -.01 0" fill="none" />
        <text fontSize="8" fontWeight="600" fill="currentColor"><textPath href={`#${id}r`} startOffset="1%">{label}</textPath></text>
        <text ref={stop} y="94" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--twirl-accent,#ff5a1f)">f/16</text>
        {Array.from({ length: 60 }, (_, i) => (i > 26 && i < 34 ? null : <path key={i} d="M0 -98V-95.5" stroke="currentColor" strokeWidth=".6" opacity=".5" transform={`rotate(${i * 6})`} />))}
      </svg>
      <span className="absolute inset-[11%] overflow-hidden rounded-full bg-black shadow-[0_0_0_2px_#000,0_0_0_3px_#44444c]">
        <span ref={inner} className="absolute inset-0 block">{children ?? <img src={src} alt={alt} className="h-full w-full object-cover" />}</span>
        <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full">
          <defs>{Array.from({ length: blades }, (_, i) => { const t = (i / blades) * Math.PI * 2, s = Math.round(26 + 22 * Math.cos(t - 0.8)); return <linearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={f(Math.cos(t + 0.4) * 100)} y2={f(Math.sin(t + 0.4) * 100)}><stop stopColor={`rgb(${s + 20},${s + 20},${s + 26})`} /><stop offset="1" stopColor={`rgb(${Math.round(s * 0.5)},${Math.round(s * 0.5)},${Math.round(s * 0.56)})`} /></linearGradient>; })}</defs>
          <g ref={group} stroke="#6d6d78" strokeWidth=".7" strokeLinejoin="round">{polygons(blades, 0, 0).map((d, i) => <polygon key={i} points={d} fill={`url(#${id}${i})`} />)}</g>
        </svg>
        {/* Glass */}
        <span className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 30% 24%, rgba(255,255,255,.34), transparent 24%), radial-gradient(circle at 68% 76%, rgba(120,160,255,.2), transparent 22%)", boxShadow: "inset 0 0 26px rgba(0,0,0,.65)" }} />
      </span>
    </button>
  );
}
