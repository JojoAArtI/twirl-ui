"use client";
import { useEffect, useRef, type ReactNode } from "react";

export type PixelRippleProps = {
  /** Cell size in px. */
  cell?: number;
  gap?: number;
  color?: string;
  accent?: string;
  /** Ring speed in px per second. */
  speed?: number;
  /** Start a ring by itself every few seconds. */
  autoplay?: boolean;
  children?: ReactNode;
  className?: string;
};

/** A wall of tiles. Click anywhere and a ring of ink runs through it. */
export function PixelRipple({ cell = 26, gap = 3, color = "var(--twirl-fg,#1a1a1a)", accent = "var(--twirl-accent,#ff5a1f)", speed = 420, autoplay = true, children, className = "" }: PixelRippleProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, host = c.parentElement!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, visible = true, next = 0, n = 0, ink = "", hot = "";
    let rings: { x: number; y: number; t: number }[] = [];
    const heat = new Map<number, number>(); // tiles warmed by the pointer
    const size = () => {
      const d = Math.min(devicePixelRatio, 2);
      w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const frame = (now: number) => {
      if (n++ % 20 === 0) { const s = getComputedStyle(c); ink = s.color; hot = s.outlineColor; } // follow theme changes
      if (autoplay && !still && now > next) { rings.push({ x: Math.random() * w, y: Math.random() * h, t: now }); next = now + 2600; }
      rings = rings.filter((r) => ((now - r.t) / 1000) * speed < Math.hypot(w, h) + 200);
      ctx.clearRect(0, 0, w, h);
      const cols = Math.ceil(w / cell);
      for (let y = 0; y * cell < h; y++) for (let x = 0; x < cols; x++) {
        const cx = (x + 0.5) * cell, cy = (y + 0.5) * cell, id = y * cols + x;
        let v = 0;
        for (const r of rings) {
          const front = ((now - r.t) / 1000) * speed, d = front - Math.hypot(cx - r.x, cy - r.y);
          if (d > 0 && d < 150) v = Math.max(v, (1 - d / 150) * Math.max(0, 1 - front / 1100));
        }
        const warm = heat.get(id) ?? 0;
        if (warm > 0.02) heat.set(id, warm * 0.94); else heat.delete(id);
        v = Math.max(v, warm);
        const s = (cell - gap) * (1 - v * 0.45);
        ctx.fillStyle = v > 0.12 ? hot : ink;
        ctx.globalAlpha = 0.07 + v * 0.93;
        ctx.beginPath(); ctx.roundRect(cx - s / 2, cy - s / 2, s, s, (s / 2) * Math.min(1, v * 1.4 + 0.12)); ctx.fill();
      }
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const local = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (h / r.height)]; };
    const move = (e: PointerEvent) => { const [x, y] = local(e); heat.set(Math.floor(y / cell) * Math.ceil(w / cell) + Math.floor(x / cell), 0.8); };
    const down = (e: PointerEvent) => { const [x, y] = local(e); if (!still) rings.push({ x, y, t: performance.now() }); };
    size();
    const ro = new ResizeObserver(size); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
    io.observe(c);
    host.addEventListener("pointermove", move); host.addEventListener("pointerdown", down);
    return () => { visible = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", down); };
  }, [cell, gap, speed, autoplay]);
  return (
    <section className={`relative isolate h-[480px] w-full overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`}>
      <canvas ref={ref} aria-hidden className="absolute inset-0 -z-10 h-full w-full" style={{ color, outlineColor: accent }} />
      <div className="pointer-events-none grid h-full place-items-center px-6">
        {children ?? <h2 className="text-center text-6xl font-extrabold tracking-[-0.04em] text-[var(--twirl-fg,#1a1a1a)] md:text-8xl">Click the wall</h2>}
      </div>
    </section>
  );
}
