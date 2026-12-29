"use client";
import { animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";

export type MotionSmearProps = {
  /** Strength of the blur along the path. */
  blur?: number;
  /** How much it stretches with speed, 0-2. */
  stretch?: number;
  /** Fly home when released. */
  snapBack?: boolean;
  /** Throws itself around until someone grabs it. */
  demo?: boolean;
  children?: React.ReactNode;
  className?: string;
};

/** Wrap anything. Drag it, and it blurs and stretches along its path like a film frame. */
export function MotionSmear({ blur = 1, stretch = 1, snapBack = true, demo = true, children, className = "" }: MotionSmearProps) {
  const id = `smear${useId().replace(/\W/g, "")}`;
  const x = useMotionValue(0), y = useMotionValue(0);
  const area = useRef<HTMLDivElement>(null), outer = useRef<HTMLSpanElement>(null), inner = useRef<HTMLSpanElement>(null), gauss = useRef<SVGFEGaussianBlurElement>(null);
  const smooth = useRef({ v: 0, a: 0 }), touched = useRef(false);
  const seen = useInView(area), reduced = useReducedMotion();

  useAnimationFrame(() => {
    const el = outer.current, s = smooth.current;
    if (!el || !inner.current || reduced) return;
    const vx = x.getVelocity(), vy = y.getVelocity(), v = Math.hypot(vx, vy);
    s.v += (v - s.v) * 0.45;
    if (v > 60) s.a = Math.atan2(vy, vx);
    const b = Math.min(s.v * 0.0065 * blur, 46), k = 1 + Math.min(s.v * 0.00009 * stretch, 0.45);
    if (s.v < 25) { if (el.style.filter) { el.style.filter = el.style.transform = inner.current.style.transform = ""; } return; }
    // Turn into the direction of travel, blur and stretch there, then turn the content back.
    gauss.current?.setAttribute("stdDeviation", `${b.toFixed(1)} 0`);
    el.style.filter = b > 0.4 ? `url(#${id})` : "";
    el.style.transform = `rotate(${s.a}rad) scale(${k}, ${1 / k})`;
    inner.current.style.transform = `rotate(${-s.a}rad)`;
  });

  useEffect(() => {
    if (!demo || !seen || reduced) return;
    let i = 0;
    const t = setInterval(() => {
      if (touched.current) return;
      const w = Math.min((area.current?.clientWidth ?? 400) * 0.3, 260), [tx, ty] = [[-w, -36], [w, 44], [w * 0.4, -64], [0, 0]][i++ % 4];
      const spring = { type: "spring", stiffness: 230, damping: 19 } as const;
      animate(x, tx, spring); animate(y, ty, spring);
    }, 1150);
    return () => clearInterval(t);
  }, [demo, seen, reduced, x, y]);

  return (
    <div ref={area} className={`grid w-full place-items-center py-20 ${className}`}>
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id} x="-80%" y="-30%" width="260%" height="160%"><feGaussianBlur ref={gauss} stdDeviation="0" /></filter></svg>
      <motion.div
        drag dragMomentum={!snapBack} dragSnapToOrigin={snapBack} dragTransition={{ bounceStiffness: 320, bounceDamping: 17 }}
        onPointerDown={() => { touched.current = true; x.stop(); y.stop(); }}
        style={{ x, y }} className="cursor-grab touch-none select-none active:cursor-grabbing"
      >
        <span ref={outer} className="block"><span ref={inner} className="block">
          {children ?? <span className="flex items-center gap-4 rounded-[28px] bg-[var(--twirl-accent,#ff5a1f)] p-4 pr-8 text-[var(--twirl-ink,#1a1a1a)]"><img src="/demo/01.webp" alt="" draggable={false} className="h-20 w-20 rounded-2xl object-cover object-top" /><span className="text-4xl font-extrabold tracking-[-0.04em]">Throw me</span></span>}
        </span></span>
      </motion.div>
    </div>
  );
}
