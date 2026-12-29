"use client";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

export type ClusterLogo = { label: string; icon: ReactNode; color?: string; text?: string };
export type LogoClusterProps = {
  logos?: ClusterLogo[];
  /** What sits in the middle. */
  children?: ReactNode;
  /** Tile size in px. */
  size?: number;
  /** Seconds per turn. 0 stands still. */
  spin?: number;
  /** How hard the pointer pushes. */
  push?: number;
  className?: string;
};

const p = (d: string) => <svg aria-hidden viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="currentColor"><path d={d} /></svg>;
const INK = "var(--twirl-ink,#1a1a1a)", PAPER = "var(--twirl-paper,#f6f6f6)", A = "var(--twirl-accent,#ff5a1f)", B = "var(--twirl-accent-2,#2440ff)", G = "var(--twirl-accent-3,#1f7a52)";
// Made-up brands. Pass your own.
const LOGOS: ClusterLogo[] = [
  { label: "Sunday", color: A, text: INK, icon: p("M12 1.5C13 8.5 15.5 11 22.5 12C15.5 13 13 15.5 12 22.5C11 15.5 8.5 13 1.5 12C8.5 11 11 8.5 12 1.5Z") },
  { label: "Halves", color: PAPER, text: B, icon: p("M12 2A10 10 0 0 0 12 22ZM14 4.5A7.5 7.5 0 0 1 14 19.5Z") },
  { label: "Volt", color: B, text: PAPER, icon: p("M13.5 1.5L13 9.5L20.5 9.5L9.5 22.5L10.8 14L3.5 14Z") },
  { label: "Petal", color: INK, text: "#ff9ecb", icon: p("M12 12C6 11 5 3 12 2C19 3 18 11 12 12C13 6 21 5 22 12C21 19 13 18 12 12C18 13 19 21 12 22C5 21 6 13 12 12C11 18 3 19 2 12C3 5 11 6 12 12Z") },
  { label: "Stack", color: G, text: PAPER, icon: p("M12 2L22 7L12 12L2 7ZM2 11.5L12 16.5L22 11.5V14L12 19L2 14ZM2 17L12 22L22 17V18.5L12 23.5L2 18.5Z") },
  { label: "Drop", color: PAPER, text: A, icon: p("M12 1.5C16 7.5 19.5 11 19.5 15A7.5 7.5 0 0 1 4.5 15C4.5 11 8 7.5 12 1.5Z") },
  { label: "Four", color: A, text: PAPER, icon: p("M2 2H11V11H2ZM13 2H22V11A9 9 0 0 1 13 2ZM2 13A9 9 0 0 1 11 22H2ZM13 13H22V22H13Z") },
  { label: "Orbit", color: INK, text: PAPER, icon: p("M12 2A10 10 0 1 1 2 12H6A6 6 0 1 0 12 6ZM5 2A3 3 0 1 1 5 8A3 3 0 1 1 5 2Z") },
];

/** Logos burst out of the middle and settle into a loose, turning ring. Reach in and they scatter, bump and drift home. */
export function LogoCluster({ logos = LOGOS, children, size = 92, spin = 44, push = 1, className = "" }: LogoClusterProps) {
  const root = useRef<HTMLDivElement>(null), core = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.4 }), reduced = useReducedMotion(), n = logos.length;

  useEffect(() => {
    if (!seen) return;
    const el = root.current!, tiles = [...el.querySelectorAll<HTMLElement>("[data-tile]")];
    const s = tiles.map((_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, r: (i % 2 ? 1 : -1) * 70, grow: 0, wait: 0.25 + i * 0.075 }));
    let raf = 0, last = performance.now(), time = 0, px = 1e5, py = 1e5, kick = 0;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 32) / 1000; last = now; time += dt;
      const W = el.clientWidth, H = el.clientHeight, fit = Math.min(1, W / 440), ring = Math.min(W, H) / 2 - size * fit * 0.56, d = size * fit * 1.06;
      s.forEach((t, i) => {
        if (time < t.wait) return;
        // Every other tile sits closer in, so the ring looks packed by hand.
        const a = (i / n) * Math.PI * 2 - Math.PI / 2 + (spin ? (time / spin) * Math.PI * 2 : 0), far = ring * (i % 2 ? 0.84 : 1);
        let fx = (Math.cos(a) * far - t.x) * 62, fy = (Math.sin(a) * far - t.y) * 62;
        const dx = t.x - px, dy = t.y - py, near = Math.hypot(dx, dy) || 1, reach = 130 * fit;
        if (near < reach) { const f = (1 - near / reach) * 9500 * push; fx += (dx / near) * f; fy += (dy / near) * f; }
        t.vx = (t.vx + fx * dt) * Math.exp(-dt * 7); t.vy = (t.vy + fy * dt) * Math.exp(-dt * 7);
        t.x += t.vx * dt; t.y += t.vy * dt;
        t.r += (Math.max(-28, Math.min(28, t.vx * 0.05)) + (i % 2 ? 5 : -5) - t.r) * (1 - Math.exp(-dt * 8)); t.grow += (1 - t.grow) * (1 - Math.exp(-dt * 11));
      });
      // Nothing overlaps: push touching pairs apart, and everyone off the middle.
      for (let i = 0; i < n; i++) {
        const a = s[i], m = Math.hypot(a.x, a.y), hub = d * 1.12;
        if (a.grow > 0.9 && m < hub && m > 0) { a.x *= hub / m; a.y *= hub / m; }
        for (let j = i + 1; j < n; j++) {
          const b = s[j], dx = b.x - a.x, dy = b.y - a.y, m2 = Math.hypot(dx, dy) || 1, o = d - m2;
          if (o > 0 && a.grow > 0.6 && b.grow > 0.6) { const ux = (dx / m2) * o * 0.4, uy = (dy / m2) * o * 0.4; a.x -= ux; a.y -= uy; b.x += ux; b.y += uy; }
        }
        tiles[i].style.transform = `translate(-50%,-50%) translate(${a.x}px,${a.y}px) rotate(${a.r}deg) scale(${a.grow * fit})`;
      }
      if (time > 0.2 && !kick) kick = time;
      const beat = kick ? Math.max(0, 1 - (time - kick) * 1.4) : 0;
      if (core.current) core.current.style.transform = `translate(-50%,-50%) scale(${fit * (1 + Math.sin(beat * 16) * beat * 0.14)})`;
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    if (reduced) { for (let k = 0; k < 240; k++) { last = 0; frame(16); } } else raf = requestAnimationFrame(frame);
    const move = (e: PointerEvent) => { const b = el.getBoundingClientRect(); px = e.clientX - b.left - b.width / 2; py = e.clientY - b.top - b.height / 2; }, off = () => { px = py = 1e5; };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", off);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", off); };
  }, [seen, n, size, spin, push, reduced]);

  return (
    <div ref={root} className={`relative aspect-square w-full max-w-[440px] ${className}`}>
      <ul>
        {logos.map((l) => (
          <li key={l.label} data-tile className="absolute left-1/2 top-1/2 grid place-items-center rounded-[30%] will-change-transform" style={{ width: size, height: size, background: l.color ?? INK, color: l.text ?? PAPER, boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.14)", transform: "translate(-50%,-50%) scale(0)" }}>{l.icon}<span className="sr-only">{l.label}</span></li>
        ))}
      </ul>
      <div ref={core} className="absolute left-1/2 top-1/2 grid place-items-center rounded-full bg-[var(--twirl-fg,#1a1a1a)] text-3xl font-extrabold tracking-[-0.05em] text-[var(--twirl-bg,#f6f6f6)]" style={{ width: size * 1.18, height: size * 1.18, transform: "translate(-50%,-50%)" }}>{children ?? "You"}</div>
    </div>
  );
}
