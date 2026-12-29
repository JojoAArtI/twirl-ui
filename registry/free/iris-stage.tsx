"use client";
import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type IrisScene = { title: string; text?: string; image?: string; background?: string; color?: string; content?: React.ReactNode };
export type IrisStageProps = {
  scenes?: IrisScene[];
  /** Seconds per opening. */
  duration?: number;
  /** Softness of the edge in px. 0 cuts hard. */
  soft?: number;
  /** Moves on by itself every so many seconds until someone clicks. 0 is off. */
  autoPlay?: number;
  onChange?: (index: number) => void;
  className?: string;
};

const SCENES: IrisScene[] = [
  { title: "Harbour", text: "Click anywhere to go on", image: "/demo/06.webp" },
  { title: "Night shift", text: "Black, white and one bright dot", background: "var(--twirl-ink,#1a1a1a)", color: "var(--twirl-paper,#f6f6f6)" },
  { title: "Sunflowers", text: "It opens from where you click", image: "/demo/13.webp" },
  { title: "Signal", text: "Same words, new light", background: "var(--twirl-accent,#ff5a1f)", color: "var(--twirl-ink,#1a1a1a)" },
];

/** Scenes that open out of the exact point you click, through a soft round shutter. */
export function IrisStage({ scenes = SCENES, duration = 1.1, soft = 110, autoPlay = 3, onChange, className = "" }: IrisStageProps) {
  const root = useRef<HTMLElement>(null), top = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), under = useRef<HTMLDivElement>(null), ring = useRef<HTMLSpanElement>(null);
  const [{ now, before, x, y, turn }, set] = useState({ now: 0, before: 0, x: 50, y: 50, turn: 0 });
  const p = useMotionValue(1), seen = useInView(root, { amount: 0.4 }), reduced = useReducedMotion(), touched = useRef(false);

  const go = (to: number, px = 50, py = 50) => {
    const next = (to + scenes.length) % scenes.length;
    if (next === now) return;
    set((s) => ({ now: next, before: s.now, x: px, y: py, turn: s.turn + 1 })); onChange?.(next);
  };
  useEffect(() => {
    if (!turn) return;
    const W = root.current!.clientWidth, H = root.current!.clientHeight, cx = (x / 100) * W, cy = (y / 100) * H;
    const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + soft;
    const paint = (v: number) => {
      const r = v * reach, el = top.current!;
      if (reduced) { el.style.opacity = String(v); return; }
      el.style.maskImage = el.style.webkitMaskImage = v >= 1 ? "" : `radial-gradient(circle at ${cx}px ${cy}px, #000 ${Math.max(0, r - soft)}px, rgba(0,0,0,.55) ${Math.max(0, r - soft * 0.5)}px, transparent ${r}px)`;
      inner.current!.style.transform = v >= 1 ? "" : `scale(${1 + 0.45 * (1 - v)})`;
      under.current!.style.transform = `scale(${1 + v * 0.18})`; under.current!.style.filter = v > 0 && v < 1 ? `blur(${v * 7}px)` : "";
      ring.current!.style.transform = `translate(${cx}px,${cy}px) scale(${(r / 50).toFixed(3)})`; ring.current!.style.opacity = String(0.5 * (1 - v) * Math.min(1, v * 8));
    };
    p.set(0); paint(0);
    const off = p.on("change", paint), run = animate(p, 1, { duration: reduced ? 0.25 : duration, ease: [0.6, 0, 0.15, 1] });
    return () => { off(); run.stop(); };
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!autoPlay || !seen || touched.current || reduced) return;
    const spots = [[72, 62], [24, 34], [60, 26], [34, 74]], [a, b] = spots[turn % 4];
    const t = setTimeout(() => { if (!touched.current) go(now + 1, a, b); }, autoPlay * 1000);
    return () => clearTimeout(t);
  }); // restarts with every scene

  const view = (i: number) => {
    const s = scenes[i];
    return s.content ?? (
      <div className="relative grid h-full w-full place-items-center overflow-hidden p-8 text-center" style={{ background: s.background ?? "#000", color: s.color ?? "var(--twirl-paper,#f6f6f6)" }}>
        {s.image && <><img src={s.image} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" /><span className="absolute inset-0 bg-black/30" /></>}
        <div className="relative pb-10"><h3 className="text-6xl font-extrabold leading-[0.95] tracking-[-0.055em] md:text-9xl">{s.title}</h3>{s.text && <p className="mt-4 text-xl font-medium tracking-[-0.02em]">{s.text}</p>}</div>
      </div>
    );
  };
  return (
    <section
      ref={root} aria-roledescription="carousel" aria-label="Scenes"
      onClick={(e) => { touched.current = true; const b = e.currentTarget.getBoundingClientRect(); go(now + 1, ((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100); }}
      className={`relative isolate h-[480px] w-full cursor-pointer select-none overflow-hidden bg-black ${className}`}
    >
      <div ref={under} aria-hidden className="absolute inset-0">{view(before)}</div>
      <div ref={top} key={turn} className="absolute inset-0" style={turn ? { maskImage: reduced ? undefined : "linear-gradient(transparent,transparent)" } : undefined}><div ref={inner} className="h-full w-full" style={{ transformOrigin: `${x}% ${y}%` }}>{view(now)}</div></div>
      <span ref={ring} aria-hidden className="pointer-events-none absolute -left-[50px] -top-[50px] h-[100px] w-[100px] rounded-full border border-white opacity-0" />
      <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center" onClick={(e) => e.stopPropagation()}>
        <div role="group" aria-label="Choose a scene" className="flex rounded-full bg-[var(--twirl-ink,#1a1a1a)] p-1 ring-1 ring-white/20">
          {scenes.map((s, i) => (
            <button key={i} type="button" aria-label={s.title} aria-current={i === now} className="grid h-9 w-9 place-items-center"
              onClick={(e) => { touched.current = true; const b = root.current!.getBoundingClientRect(), me = e.currentTarget.getBoundingClientRect(); go(i, ((me.left + me.width / 2 - b.left) / b.width) * 100, ((me.top + me.height / 2 - b.top) / b.height) * 100); }}>
              <span className="block h-2.5 rounded-full bg-[var(--twirl-paper,#f6f6f6)] transition-all duration-300" style={{ width: i === now ? 24 : 10, opacity: i === now ? 1 : 0.5 }} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
