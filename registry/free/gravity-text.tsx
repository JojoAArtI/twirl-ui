"use client";
import { useEffect, useRef } from "react";

export type GravityTextProps = {
  text?: string;
  gravity?: number;
  /** How much speed survives a hit, 0-1. */
  bounce?: number;
  /** Letter size in px. */
  size?: number;
  /** Drop at once, or wait for the first click. */
  autoDrop?: boolean;
  className?: string;
};

type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; held?: boolean };

/** Letters with weight. They fall, pile up, and can be thrown around. */
export function GravityText({ text = "Pick me up and throw me", gravity = 1, bounce = 0.45, size = 84, autoDrop = true, className = "" }: GravityTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useRef({ gravity, bounce });
  live.current = { gravity, bounce };
  useEffect(() => {
    const box = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the sentence just stays readable
    const els = [...box.querySelectorAll<HTMLElement>("[data-letter]")];
    let bodies: Body[] = [], raf = 0, visible = false, going = false, held: Body | null = null, last = 0;

    const start = () => {
      const o = box.getBoundingClientRect(), k = o.width / box.offsetWidth || 1; // k: the box may sit inside a scaled parent
      bodies = els.map((el) => {
        el.style.transform = "";
        const r = el.getBoundingClientRect();
        const w = r.width / k, h = r.height / k;
        return { el, x: (r.left - o.left) / k + w / 2, y: (r.top - o.top) / k + h / 2, vx: (Math.random() - 0.5) * 3, vy: 0, a: 0, va: (Math.random() - 0.5) * 0.08, r: Math.max(w * 0.5, h * 0.34) };
      });
      const home = bodies.map((b) => [b.x, b.y]);
      going = true;
      step = () => {
        const W = box.offsetWidth, H = box.offsetHeight, { gravity: g, bounce: e } = live.current;
        for (let pass = 0; pass < 3; pass++) {
          for (const b of bodies) {
            if (b.held) continue;
            b.vy += g * 0.22; b.x += b.vx / 3; b.y += b.vy / 3; b.a += b.va / 3;
            if (b.y + b.r > H) { b.y = H - b.r; b.vy *= -e; b.vx *= 0.94; b.va = b.vx / b.r; if (Math.abs(b.vy) < 0.8) b.vy = 0; }
            if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy) * e; }
            if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx) * e; }
            if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * e; }
          }
          for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
            const p = bodies[i], q = bodies[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, over = p.r + q.r - d;
            if (over <= 0) continue;
            const nx = dx / d, ny = dy / d, pw = p.held ? 0 : q.held ? 1 : 0.5;
            p.x -= nx * over * pw; p.y -= ny * over * pw; q.x += nx * over * (1 - pw); q.y += ny * over * (1 - pw);
            const hit = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (hit < 0) { const f = hit * (1 + e) * 0.5; p.vx += f * nx; p.vy += f * ny; q.vx -= f * nx; q.vy -= f * ny; p.va *= 0.96; q.va *= 0.96; }
          }
        }
        bodies.forEach((b, i) => { b.el.style.transform = `translate(${b.x - home[i][0]}px,${b.y - home[i][1]}px) rotate(${b.a}rad)`; });
      };
    };
    let step = () => {};
    const frame = (now: number) => {
      if (now - last > 12) { last = now; if (going) step(); } // the same speed on fast screens
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const at = (e: PointerEvent) => { const r = box.getBoundingClientRect(), k = r.width / box.offsetWidth || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
    const down = (e: PointerEvent) => {
      if (!going) return start();
      const [x, y] = at(e);
      held = bodies.find((b) => Math.hypot(b.x - x, b.y - y) < b.r * 1.3) ?? null;
      if (held) { held.held = true; box.setPointerCapture(e.pointerId); return; }
      // An empty spot kicks everything nearby.
      for (const b of bodies) { const d = Math.hypot(b.x - x, b.y - y) || 1, f = Math.max(0, 1 - d / 320) * 26; b.vx += ((b.x - x) / d) * f; b.vy += ((b.y - y) / d) * f - f * 0.5; b.va += (Math.random() - 0.5) * 0.3; }
    };
    const move = (e: PointerEvent) => { if (!held) return; const [x, y] = at(e); held.vx = held.vx * 0.5 + (x - held.x) * 0.5; held.vy = held.vy * 0.5 + (y - held.y) * 0.5; held.x = x; held.y = y; };
    const up = () => { if (held) held.held = false; held = null; };
    box.addEventListener("pointerdown", down); box.addEventListener("pointermove", move); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
      if (visible && autoDrop && !going && !timer) timer = window.setTimeout(start, 900);
    });
    io.observe(box);
    return () => { visible = false; clearTimeout(timer); cancelAnimationFrame(raf); io.disconnect(); box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", move); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up); els.forEach((el) => (el.style.transform = "")); };
  }, [text, size, autoDrop]);
  return (
    <div ref={ref} className={`relative h-[480px] w-full touch-none select-none overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`}>
      <p className="sr-only">{text}</p>
      <div aria-hidden className="flex flex-wrap justify-center gap-x-[0.28em] px-6 pt-10 font-extrabold leading-none tracking-[-0.03em] text-[var(--twirl-fg,#1a1a1a)]" style={{ fontSize: `min(${size}px, 15vw)` }}>
        {text.split(" ").map((word, i) => (
          <span key={i} className="inline-flex">
            {[...word].map((ch, k) => <span key={k} data-letter className={`inline-block cursor-grab will-change-transform ${(i * 3 + k) % 7 === 0 ? "text-[var(--twirl-accent,#ff5a1f)]" : ""}`}>{ch}</span>)}
          </span>
        ))}
      </div>
    </div>
  );
}
