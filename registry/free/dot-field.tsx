"use client";
import { useEffect, useRef, type ReactNode } from "react";

export type DotFieldProps = {
  /** Grid spacing in px. */
  spacing?: number;
  radius?: number;
  color?: string;
  /** How hard the cursor pushes. */
  strength?: number;
  /** Dots near the cursor light up in the accent color. */
  highlight?: boolean;
  children?: ReactNode;
  className?: string;
};

export function DotField({ spacing = 22, radius = 1.6, color = "var(--twirl-fg,#111)", strength = 60, highlight = true, children, className = "" }: DotFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, onScreen = true;
    let dots: { x: number; y: number; ox: number; oy: number; vx: number; vy: number }[] = [];
    const m = { x: -9999, y: -9999 };
    const css = getComputedStyle(c);
    const fill = css.color, accent = css.getPropertyValue("--twirl-accent").trim() || "#ff5a1f";
    function size() {
      const dpr = Math.min(devicePixelRatio, 2);
      w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (let y = spacing / 2; y < h; y += spacing) for (let x = spacing / 2; x < w; x += spacing) dots.push({ x, y, ox: x, oy: y, vx: 0, vy: 0 });
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - m.x, dy = d.y - m.y, dist = Math.hypot(dx, dy) || 1;
        if (!reduce && dist < 140) { const f = (1 - dist / 140) * strength * 0.02; d.vx += (dx / dist) * f; d.vy += (dy / dist) * f; }
        d.vx += (d.ox - d.x) * 0.08; d.vy += (d.oy - d.y) * 0.08; d.vx *= 0.82; d.vy *= 0.82;
        d.x += d.vx; d.y += d.vy;
        const near = highlight && dist < 110;
        ctx.fillStyle = near ? accent : fill;
        ctx.beginPath(); ctx.arc(d.x, d.y, near ? radius * (1 + (1 - dist / 110) * 1.5) : radius, 0, 6.283); ctx.fill();
      }
      raf = onScreen ? requestAnimationFrame(frame) : 0; // paused while off-screen
    }
    size(); frame();
    const ro = new ResizeObserver(size); ro.observe(c);
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; };
    const lv = () => { m.x = m.y = -9999; };
    const host = c.parentElement!;
    host.addEventListener("pointermove", mv); host.addEventListener("pointerleave", lv);
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !raf) raf = requestAnimationFrame(frame); });
    io.observe(c);
    return () => { io.disconnect(); cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener("pointermove", mv); host.removeEventListener("pointerleave", lv); };
  }, [spacing, radius, strength, highlight, color]);
  return (
    <section className={`relative isolate h-[480px] w-full overflow-hidden bg-[var(--twirl-bg,#f1eee6)] ${className}`}>
      <canvas ref={ref} aria-hidden className="absolute inset-0 -z-10 h-full w-full" style={{ color }} />
      <div className="pointer-events-none grid h-full place-items-center">
        {children ?? <h2 className="text-6xl font-semibold tracking-tighter text-[var(--twirl-fg,#111)] md:text-8xl">Push the <span className="font-serif font-normal italic">field</span></h2>}
      </div>
    </section>
  );
}
