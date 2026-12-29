"use client";
import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type SpokeLoaderProps = {
  /** Set it from your own loading state. Without it the loader runs for `wait` seconds. */
  ready?: boolean;
  wait?: number;
  /** Starts over every few seconds. */
  loop?: boolean;
  spokes?: number;
  /** Softness of the opening edge in px. */
  soft?: number;
  background?: string;
  color?: string;
  /** Fires once the page is fully open. */
  onOpen?: () => void;
  /** What is behind the loader. */
  children?: React.ReactNode;
  className?: string;
};

const pause = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

/** A plain spinner that falls into a single dot. The dot drops, bounces, and opens like an eye onto your page. */
export function SpokeLoader({ ready, wait = 1.6, loop = true, spokes = 12, soft = 70, background = "var(--twirl-ink,#1a1a1a)", color = "var(--twirl-paper,#f6f6f6)", onOpen, children, className = "" }: SpokeLoaderProps) {
  const root = useRef<HTMLElement>(null), cover = useRef<HTMLDivElement>(null), wheel = useRef<SVGGElement>(null), dot = useRef<HTMLSpanElement>(null), page = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.3 }), reduced = useReducedMotion();
  const pull = useMotionValue(0), size = useMotionValue(0), hop = useMotionValue(0), iris = useMotionValue(0);
  const [open, setOpen] = useState(false), done = useRef(onOpen); done.current = onOpen;

  useEffect(() => {
    if (!seen) return;
    let live = true, turn = 0, last = performance.now(), raf = 0;
    const start = last;
    const paint = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000, k = pull.get(), h = hop.get(); last = now;
      // It spins faster as it tightens, like a skater.
      turn += dt * (30 + k * 1500) * (reduced ? 0 : 1);
      if (wheel.current) {
        wheel.current.setAttribute("transform", `rotate(${turn})`);
        const head = ((now - start) / 1000) * spokes * 1.05;
        [...wheel.current.children].forEach((el, i) => {
          const at = 28 * (1 - k), len = 15 * (1 - k), age = (((head - i) % spokes) + spokes) % spokes;
          el.setAttribute("y1", String(-at)); el.setAttribute("y2", String(-at - len));
          (el as SVGElement).style.opacity = String(Math.max(k, 0.14 + 0.86 * (1 - age / spokes) ** 1.6));
        });
        wheel.current.style.visibility = k >= 0.999 ? "hidden" : "";
      }
      if (dot.current) dot.current.style.transform = `translateY(${h}px) scale(${size.get() * (1 - Math.min(0.35, Math.abs(hop.getVelocity()) * 0.00018))}, ${size.get() * (1 + Math.min(0.6, Math.abs(hop.getVelocity()) * 0.0003))})`;
      const r = iris.get();
      if (cover.current) cover.current.style.maskImage = cover.current.style.webkitMaskImage = r > 0 ? `radial-gradient(circle at 50% calc(50% + ${h}px), transparent ${Math.max(0, r - soft)}px, #000 ${r}px)` : "";
      const reach = Math.hypot(root.current?.clientWidth ?? 0, root.current?.clientHeight ?? 0) / 2 + soft;
      if (page.current) page.current.style.transform = `scale(${1.3 - 0.3 * Math.min(1, r / reach)})`;
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    (async () => {
      do {
        pull.set(0); size.set(0); hop.set(0); iris.set(0); setOpen(false);
        if (ready === false) return;
        await pause(ready ? 0 : wait); if (!live) return;
        const reach = Math.hypot(root.current!.clientWidth, root.current!.clientHeight) / 2 + soft;
        if (reduced) iris.set(reach);
        else {
          animate(size, 1, { delay: 0.42, type: "spring", stiffness: 420, damping: 16 });
          await animate(pull, 1, { duration: 0.6, ease: [0.7, 0, 0.9, 0.5] }); if (!live) return;
          await animate(hop, [0, -64, 0, -18, 0], { duration: 0.85, times: [0, 0.36, 0.7, 0.86, 1], ease: ["easeOut", "easeIn", "easeOut", "easeIn"] }); if (!live) return;
          await animate(size, 0.35, { duration: 0.16, ease: "easeIn" }); if (!live) return;
          animate(size, 0, { duration: 0.1 });
          await animate(iris, reach, { duration: 1.15, ease: [0.65, 0, 0.2, 1] });
        }
        if (!live) return;
        setOpen(true); done.current?.();
        await pause(2.4);
      } while (live && loop && ready === undefined);
    })();
    return () => { live = false; cancelAnimationFrame(raf); [pull, size, hop, iris].forEach((v) => v.stop()); };
  }, [seen, ready, wait, loop, spokes, soft, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section ref={root} aria-busy={!open} className={`relative isolate h-[480px] w-full overflow-hidden ${className}`}>
      <div ref={page} className="absolute inset-0 will-change-transform">
        {children ?? (
          <div className="relative h-full w-full">
            <img src="/demo/08.webp" alt="" className="h-full w-full object-cover" />
            <p className="absolute inset-0 grid place-items-center p-8 text-center text-6xl font-extrabold leading-[0.95] tracking-[-0.05em] text-[var(--twirl-paper,#f6f6f6)] [text-shadow:0_4px_40px_rgba(0,0,0,.45)] md:text-8xl">Good morning</p>
          </div>
        )}
      </div>
      <div ref={cover} className="absolute inset-0 grid place-items-center" style={{ background, color, visibility: open ? "hidden" : undefined }}>
        <svg aria-hidden viewBox="-50 -50 100 100" className="h-28 w-28 overflow-visible [grid-area:1/1]"><g ref={wheel} stroke="currentColor" strokeWidth="7" strokeLinecap="round">{Array.from({ length: spokes }, (_, i) => <line key={i} y1="-28" y2="-43" transform={`rotate(${(i / spokes) * 360})`} opacity={((i + 1) / spokes).toFixed(2)} />)}</g></svg>
        <span ref={dot} aria-hidden className="h-6 w-6 rounded-full bg-current [grid-area:1/1]" style={{ transform: "scale(0)" }} />
        <span role="status" className="sr-only">{open ? "" : "Loading"}</span>
      </div>
    </section>
  );
}
