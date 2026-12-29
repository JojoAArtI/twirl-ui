"use client";
import { AnimatePresence, motion, useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

export type ProximityFinderProps = {
  /** What is hidden. */
  name?: string;
  /** Picture that appears when it is found. */
  image?: string;
  foundLabel?: string;
  /** Pixels in one metre. */
  scale?: number;
  /** Searches by itself until someone joins in. */
  demo?: boolean;
  far?: string;
  near?: string;
  onFound?: () => void;
  className?: string;
};

const SPOTS = [[0.78, 0.34], [0.24, 0.3], [0.62, 0.72], [0.42, 0.24], [0.84, 0.66]];

/** Hot and cold. An arrow rides on the pointer, points at something hidden and counts down the distance. */
export function ProximityFinder({ name = "the good boy", image = "/demo/01.webp", foundLabel = "Found", scale = 70, demo = true, far = "var(--twirl-accent-2,#2440ff)", near = "var(--twirl-accent-3,#1f7a52)", onFound, className = "" }: ProximityFinderProps) {
  const area = useRef<HTMLDivElement>(null), rider = useRef<HTMLDivElement>(null), arrow = useRef<SVGSVGElement>(null), number = useRef<HTMLSpanElement>(null), heat = useRef<HTMLDivElement>(null), rings = useRef<HTMLSpanElement>(null);
  const s = useRef({ x: 0.2, y: 0.78, gx: 0.2, gy: 0.78, a: 0, t: 0, phase: 0, mine: false });
  const [spot, setSpot] = useState(0), [found, setFound] = useState(false);
  const seen = useInView(area), reduced = useReducedMotion();
  const [tx, ty] = SPOTS[spot % SPOTS.length];

  const again = () => { setFound(false); setSpot((n) => n + 1); s.current.t = 0; };
  useAnimationFrame((_, dt) => {
    const el = area.current, c = s.current;
    if (!seen || !el) return;
    const W = el.clientWidth, H = el.clientHeight, step = Math.min(dt, 50) / 1000;
    c.t += step;
    if (!c.mine && demo && !reduced) {
      if (found) { if (c.t > 2.4) again(); return; }
      // Wanders in: overshoots around the target and closes on it.
      const k = Math.max(0, 1 - c.t / 3.6);
      c.gx = Math.min(0.92, Math.max(0.08, tx + Math.sin(c.t * 2.1 + spot) * 0.34 * k)); c.gy = Math.min(0.84, Math.max(0.16, ty + Math.cos(c.t * 1.7 + spot) * 0.4 * k));
    }
    const pull = 1 - Math.exp(-step * 9);
    c.x += (c.gx - c.x) * pull; c.y += (c.gy - c.y) * pull;
    const dx = (tx - c.x) * W, dy = (ty - c.y) * H, d = Math.hypot(dx, dy), close = Math.max(0, 1 - d / (Math.min(W, H) * 0.95));
    if (d > 6) {
      const want = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      c.a += ((((want - c.a) % 360) + 540) % 360 - 180) * (1 - Math.exp(-step * 12));
    }
    c.phase = (c.phase + step * (0.45 + close * 1.5)) % 1;
    if (rider.current) rider.current.style.transform = `translate(${c.x * W}px, ${c.y * H}px)`;
    if (arrow.current) arrow.current.style.transform = `rotate(${c.a}deg)`;
    if (number.current) number.current.textContent = (d / scale).toFixed(1);
    if (heat.current) heat.current.style.opacity = String(found ? 1 : close ** 1.6);
    if (rings.current) [...rings.current.children].forEach((r, i) => { const p = (c.phase + i / 3) % 1; (r as HTMLElement).style.transform = `scale(${0.35 + p * 1.5})`; (r as HTMLElement).style.opacity = String((1 - p) * 0.32); });
    if (!found && d < 26) { setFound(true); c.t = 0; onFound?.(); }
  });

  const go = (e: React.PointerEvent) => { const b = area.current!.getBoundingClientRect(); Object.assign(s.current, { mine: true, gx: (e.clientX - b.left) / b.width, gy: (e.clientY - b.top) / b.height }); };
  return (
    <div
      ref={area} tabIndex={0} role="group" aria-label={`Find ${name}. Move the pointer, or use the arrow keys`}
      onPointerMove={go} onPointerDown={go}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        const c = s.current; c.mine = true; c.gx = Math.min(0.96, Math.max(0.04, c.gx + d[0] * 0.05)); c.gy = Math.min(0.96, Math.max(0.04, c.gy + d[1] * 0.08));
      }}
      className={`relative h-[480px] w-full touch-pan-y select-none overflow-hidden text-[var(--twirl-paper,#f6f6f6)] ${className}`}
      style={{ background: `linear-gradient(150deg, color-mix(in oklab, ${far} 60%, #000), ${far})` }}
    >
      <div ref={heat} className="absolute inset-0 opacity-0" style={{ background: `linear-gradient(150deg, color-mix(in oklab, ${near} 75%, #000), color-mix(in oklab, ${near} 82%, #fff))` }} />
      <AnimatePresence>
        {found && (
          <motion.div key="hit" className="pointer-events-none absolute" style={{ left: `${tx * 100}%`, top: `${ty * 100}%` }} exit={{ opacity: 0, scale: 0.4 }}>
            {[0, 1, 2].map((i) => <motion.span key={i} className="absolute -left-20 -top-20 h-40 w-40 rounded-full border-2 border-current" initial={{ scale: 0.3, opacity: 0.8 }} animate={{ scale: 2.6 + i * 0.7, opacity: 0 }} transition={{ duration: 1.1 + i * 0.2, delay: i * 0.09, ease: "easeOut" }} />)}
            <motion.img src={image} alt="" className="absolute -left-14 -top-14 h-28 w-28 max-w-none rounded-full border-4 border-current object-cover object-top" initial={reduced ? false : { scale: 0, rotateY: 540 }} animate={{ scale: 1, rotateY: 0 }} transition={{ type: "spring", stiffness: 130, damping: 15 }} />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div className="pointer-events-none absolute inset-0" animate={{ opacity: found ? 0 : 1 }} transition={{ duration: 0.2 }}>
        <div ref={rider} aria-hidden className="absolute left-0 top-0">
          <span ref={rings}>{[0, 1, 2].map((i) => <i key={i} className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-current opacity-0" />)}</span>
          <svg ref={arrow} viewBox="0 0 24 24" fill="currentColor" className="absolute -left-9 -top-9 h-[72px] w-[72px]"><path d="M12 2L20.5 20.6C20.9 21.4 20 22.2 19.2 21.8L12 18.2L4.8 21.8C4 22.2 3.1 21.4 3.5 20.6Z" /></svg>
        </div>
      </motion.div>
      <p className="pointer-events-none absolute left-7 top-6 text-lg font-bold leading-tight tracking-[-0.02em]"><span className="block text-sm font-medium opacity-75">Looking for</span>{name}</p>
      <p aria-hidden className="pointer-events-none absolute bottom-5 left-7 text-6xl font-extrabold tabular-nums tracking-[-0.05em]">{found ? foundLabel : <><span ref={number}>0.0</span> m</>}</p>
      <p aria-live="polite" className="sr-only">{found ? `${foundLabel}: ${name}` : ""}</p>
      {found && <button type="button" onClick={() => { s.current.mine = true; again(); }} className="absolute bottom-6 right-6 rounded-full bg-[var(--twirl-paper,#f6f6f6)] px-5 py-2.5 font-bold text-[var(--twirl-ink,#1a1a1a)] transition active:scale-95">Hide again</button>}
    </div>
  );
}
