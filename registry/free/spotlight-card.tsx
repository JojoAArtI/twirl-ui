"use client";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

export type SpotlightCardProps = {
  /** Text on the card. */
  children?: ReactNode;
  /** Picture that is only there in the light. */
  src?: string;
  alt?: string;
  color?: string;
  /** Radius of the light in px. */
  size?: number;
  /** Lights the edge of the card too. */
  borderGlow?: boolean;
  /** Searches the card by itself until a pointer takes over. */
  wander?: boolean;
  className?: string;
};

/** A card in the dark and a torch in your hand. The beam trails the pointer and brings out what is hidden there. */
export function SpotlightCard({ children, src = "/demo/06.webp", alt = "", color = "var(--twirl-accent,#ff5a1f)", size = 230, borderGlow = true, wander = true, className = "" }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref), reduced = useReducedMotion();

  // Written to CSS variables, so React never renders while the light moves.
  useEffect(() => {
    const el = ref.current!;
    if (!seen) return;
    let raf = 0, last = performance.now(), x = 0.7, y = 0.35, vx = 0, vy = 0, r = 0, goal: [number, number] | null = null, press = 1, swell = 1;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 32) / 1000, t = now / 1000; last = now;
      const [gx, gy] = goal ?? (wander && !reduced ? [0.5 + Math.sin(t * 0.7) * 0.36, 0.45 + Math.sin(t * 1.13) * 0.3] : [0.7, 0.35]);
      const k = goal ? 150 : 26, c = goal ? 17 : 9;
      vx += ((gx - x) * k - vx * c) * dt; vy += ((gy - y) * k - vy * c) * dt; x += vx * dt; y += vy * dt;
      swell += (press - swell) * (1 - Math.exp(-dt * 10)); r += (size - r) * (1 - Math.exp(-dt * 5));
      // Moving fast throws the beam wider in that direction, as a torch does at an angle.
      const W = el.clientWidth, H = el.clientHeight, sx = Math.min(0.6, Math.abs(vx) * 0.22), sy = Math.min(0.6, Math.abs(vy) * 0.22), flick = reduced ? 1 : 1 + Math.sin(t * 23) * Math.sin(t * 7.3) * 0.008;
      el.style.setProperty("--x", `${x * W}px`); el.style.setProperty("--y", `${y * H}px`);
      el.style.setProperty("--rx", `${r * swell * (1 + sx) * flick}px`); el.style.setProperty("--ry", `${r * swell * (1 + sy) * flick}px`);
      el.style.setProperty("--px", `${(0.5 - x) * 26}px`); el.style.setProperty("--py", `${(0.5 - y) * 26}px`);
      if (!reduced || goal || r < size - 1) raf = requestAnimationFrame(frame); else raf = 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const move = (e: PointerEvent) => { const b = el.getBoundingClientRect(); goal = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; wake(); };
    const leave = () => { goal = null; press = 1; }, down = () => { press = 1.7; }, up = () => { press = 1; };
    wake();
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave); el.addEventListener("pointerdown", down); el.addEventListener("pointerup", up);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerdown", down); el.removeEventListener("pointerup", up); };
  }, [seen, size, wander, reduced]);

  const beam = "radial-gradient(ellipse var(--rx,0px) var(--ry,0px) at var(--x,70%) var(--y,35%), #000 38%, rgba(0,0,0,.45) 66%, transparent)";
  return (
    <div ref={ref} className={`relative isolate aspect-[4/5] w-full max-w-sm touch-pan-y overflow-hidden rounded-[32px] bg-[#0d0d0f] text-[var(--twirl-paper,#f6f6f6)] ${className}`}>
      <img src={src} alt="" className="absolute -inset-4 h-[calc(100%+32px)] w-[calc(100%+32px)] max-w-none object-cover opacity-[.13] grayscale" style={{ translate: "var(--px) var(--py)" }} />
      <div className="absolute inset-0" style={{ maskImage: beam, WebkitMaskImage: beam }}><img src={src} alt={alt} className="absolute -inset-4 h-[calc(100%+32px)] w-[calc(100%+32px)] max-w-none object-cover brightness-110 saturate-[1.15]" style={{ translate: "var(--px) var(--py)" }} /></div>
      <div aria-hidden className="absolute inset-0 mix-blend-screen" style={{ background: `radial-gradient(ellipse calc(var(--rx,0px)*1.5) calc(var(--ry,0px)*1.5) at var(--x,70%) var(--y,35%), color-mix(in oklab, ${color} 42%, transparent), transparent 70%)` }} />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
      {borderGlow && <div aria-hidden className="absolute inset-0 rounded-[inherit]" style={{ padding: 2.5, background: `radial-gradient(ellipse calc(var(--rx,0px)*1.35) calc(var(--ry,0px)*1.35) at var(--x,70%) var(--y,35%), ${color}, rgba(255,255,255,.1))`, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude" }} />}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-7">
        {children ?? <><h3 className="text-5xl font-extrabold leading-[0.92] tracking-[-0.055em]">Lights off.<br />Look around.</h3><p className="mt-3 text-lg font-medium opacity-85">Press to open the beam.</p></>}
      </div>
    </div>
  );
}
