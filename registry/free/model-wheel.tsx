"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type ModelWheelProps = {
  models?: string[];
  defaultIndex?: number;
  /** Milliseconds between turns until someone takes over. 0 stands still. */
  hold?: number;
  color?: string;
  onChange?: (model: string, index: number) => void;
  label?: string;
  className?: string;
};

const NAMES = ["Claude", "GPT", "Gemini", "Llama", "Mistral", "Grok", "DeepSeek", "Qwen", "Command"];
const H = 88, STEP = 27, R = H / 2 / Math.tan(((STEP / 2) * Math.PI) / 180);
const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** Big names on a heavy drum. Flick it, use the arrow keys, or let it turn. */
export function ModelWheel({ models = NAMES, defaultIndex = 0, hold = 1500, color = "var(--twirl-accent,#ff5a1f)", onChange, label = "Model", className = "" }: ModelWheelProps) {
  const root = useRef<HTMLDivElement>(null), drum = useRef<HTMLDivElement>(null), n = models.length;
  const pos = useMotionValue(defaultIndex), width = useSpring(200, { stiffness: 380, damping: 26 });
  const [now, setNow] = useState(defaultIndex), hand = useRef<{ y: number; from: number } | null>(null), touched = useRef(false), goal = useRef(defaultIndex);
  const seen = useInView(root, { amount: 0.5 }), reduced = useReducedMotion();

  useEffect(() => {
    const paint = (p: number) => {
      const items = drum.current?.children;
      if (!items) return;
      for (let i = 0; i < n; i++) {
        const el = items[i] as HTMLElement, d = wrap(i - p + n / 2, n) - n / 2, far = Math.abs(d);
        el.style.visibility = far > 3.2 ? "hidden" : "";
        el.style.transform = `translate(-50%,-50%) rotateX(${-d * STEP}deg) translateZ(${R}px)`;
        el.style.opacity = String(far < 0.5 ? 1 : Math.max(0, 0.62 - (far - 0.5) * 0.24));
        el.style.color = far < 0.5 ? "var(--twirl-ink,#1a1a1a)" : "";
        if (far < 0.5) width.set(el.offsetWidth + 72);
      }
      const v = Math.min(6, Math.abs(pos.getVelocity()) * 0.16);
      drum.current!.style.filter = v > 0.5 && !reduced ? `blur(${v.toFixed(1)}px)` : "";
      setNow(wrap(Math.round(p), n));
    };
    paint(pos.get()); document.fonts.ready.then(() => paint(pos.get()));
    return pos.on("change", paint);
  }, [n, pos, width, reduced]);

  const told = useRef(onChange); told.current = onChange;
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else told.current?.(models[now], now); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  const to = (v: number) => { goal.current = v; if (reduced) pos.set(v); else animate(pos, v, { type: "spring", stiffness: 210, damping: 19, mass: 1.1 }); };
  useEffect(() => {
    if (!hold || !seen || reduced) return;
    const t = setInterval(() => { if (!touched.current) to(goal.current + 1); }, hold);
    return () => clearInterval(t);
  }, [hold, seen, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const drop = () => {
    if (!hand.current) return;
    hand.current = null;
    // Half a second of coasting, then it clicks onto a name.
    to(Math.round(pos.get() + Math.max(-9, Math.min(9, pos.getVelocity() * 0.22))));
  };

  return (
    <div
      ref={root} tabIndex={0} role="spinbutton" aria-label={label} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={now} aria-valuetext={models[now]}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") touched.current = true; }} onPointerLeave={() => { if (!hand.current) touched.current = false; }} onFocus={() => { touched.current = true; }} onBlur={() => { touched.current = false; }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pos.stop(); touched.current = true; hand.current = { y: e.clientY, from: pos.get() }; }}
      onPointerMove={(e) => { if (hand.current) pos.set(hand.current.from + (hand.current.y - e.clientY) / H); }} onPointerUp={drop} onPointerCancel={drop}
      onKeyDown={(e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(goal.current + d); } }}
      className={`relative h-[400px] w-full max-w-xl cursor-grab touch-none select-none overflow-hidden rounded-[32px] text-[var(--twirl-fg,#1a1a1a)] active:cursor-grabbing ${className}`}
      style={{ perspective: 900, maskImage: "linear-gradient(transparent,#000 22%,#000 78%,transparent)", WebkitMaskImage: "linear-gradient(transparent,#000 22%,#000 78%,transparent)" }}
    >
      <motion.span aria-hidden className="absolute left-1/2 top-1/2 h-24 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ width, x: "-50%", y: "-50%", translate: "none", background: color }} />
      <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: `translateZ(${-R}px)` }}>
        <div ref={drum} aria-hidden className="absolute inset-0 [transform-style:preserve-3d]">
          {models.map((m) => <span key={m} className="absolute left-1/2 top-1/2 whitespace-nowrap text-6xl font-extrabold leading-none tracking-[-0.05em] [backface-visibility:hidden] md:text-7xl">{m}</span>)}
        </div>
      </div>
    </div>
  );
}
