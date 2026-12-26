"use client";
import { animate, motion, useAnimationFrame, useMotionTemplate, useInView, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";

export type InkHeroProps = {
  /** Use \n for a line break. */
  text?: string;
  /** Color of the droplet that follows the cursor. */
  color?: string;
  /** Droplet size in em of the headline. */
  size?: number;
  /** Resting softness of the letters in em. */
  melt?: number;
  /** Let the droplet wander by itself until the cursor arrives. */
  wander?: boolean;
  as?: "h1" | "h2" | "p";
  className?: string;
};

/** Threshold steepness that keeps edges smooth at this font size: small text needs a gentler ramp. */
function useThreshold(ref: RefObject<HTMLElement | null>, melt: number) {
  const [k, setK] = useState(12);
  useEffect(() => {
    const fit = () => ref.current && setK(Math.round(Math.min(22, Math.max(5, parseFloat(getComputedStyle(ref.current).fontSize) * melt * 4))));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [ref, melt]);
  return `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${k} ${-k * 0.45}`;
}

function Drop({ x, y, size, color, stiffness }: { x: MotionValue<number>; y: MotionValue<number>; size: number; color: string; stiffness: number }) {
  const sx = useSpring(x, { stiffness, damping: 20 }), sy = useSpring(y, { stiffness, damping: 20 });
  return <motion.span className="absolute left-0 top-0 rounded-full" style={{ x: sx, y: sy, width: `${size}em`, height: `${size}em`, marginLeft: `${-size / 2}em`, marginTop: `${-size / 2}em`, background: color }} />;
}

/** A headline made of liquid ink. A droplet trails the cursor, fuses with the letters it touches and bleeds color into them. Click to splash. */
export function InkHero({ text = "Touch\nthe ink", color = "var(--twirl-accent,#ff5a1f)", size = 0.5, melt = 0.03, wander = true, as = "h2", className = "" }: InkHeroProps) {
  const Tag = as;
  const root = useRef<HTMLHeadingElement>(null);
  const splash = useRef<HTMLSpanElement>(null);
  const id = `ink${useId().replace(/\W/g, "")}`;
  const reduced = useReducedMotion();
  const matrix = useThreshold(root, melt);
  const x = useMotionValue(-400), y = useMotionValue(-400);
  const blur = useMotionValue(reduced ? melt : 0.35);
  const filter = useMotionTemplate`blur(${blur}em) url(#${id})`;
  const held = useRef(false);
  const seen = useInView(root);

  useEffect(() => {
    if (reduced) { blur.set(melt); return; }
    const a = animate(blur, melt, { duration: 1.8, ease: [0.22, 1, 0.36, 1] });
    return () => a.stop();
  }, [blur, melt, reduced]);

  useAnimationFrame((t) => {
    const el = root.current;
    if (!el || reduced || !wander || !seen || held.current) return;
    x.set(el.offsetWidth * (0.5 + 0.44 * Math.sin(t / 2300)));
    y.set(el.offsetHeight * (0.5 + 0.32 * Math.sin(t / 1500 + 1)));
  });

  const move = (e: React.PointerEvent) => {
    if (reduced) return;
    const r = root.current!.getBoundingClientRect();
    held.current = true;
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };
  const burst = (e: React.PointerEvent) => {
    if (reduced) return;
    const r = root.current!.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(root.current!).fontSize);
    for (let i = 0; i < 9; i++) {
      const d = document.createElement("span"), s = em * (0.12 + Math.random() * 0.2), a = (i / 9) * Math.PI * 2 + Math.random(), dist = em * (0.6 + Math.random() * 0.9);
      d.style.cssText = `position:absolute;border-radius:50%;width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px;background:${color}`;
      splash.current!.append(d);
      d.animate([{ transform: "none" }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) scale(0)` }], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" }).onfinish = () => d.remove();
    }
  };

  return (
    <div className={`relative w-full select-none py-[0.25em] text-center font-extrabold leading-[0.92] tracking-[-0.025em] text-[var(--twirl-fg,#1a1a1a)] ${className || "text-[clamp(64px,15vw,200px)]"}`} onPointerMove={move} onPointerDown={burst} onPointerLeave={() => (held.current = false)}>
      <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
        <filter id={id} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          <feColorMatrix values={matrix} />
        </filter>
      </svg>
      <motion.div style={{ filter }}>
        <Tag ref={root} className="relative whitespace-pre-line">
          {text}
          {!reduced && (
            <span aria-hidden className="pointer-events-none absolute inset-0">
              <Drop x={x} y={y} size={size} color={color} stiffness={260} />
              <Drop x={x} y={y} size={size * 0.7} color={color} stiffness={130} />
              <Drop x={x} y={y} size={size * 0.45} color={color} stiffness={70} />
              <span ref={splash} />
            </span>
          )}
        </Tag>
      </motion.div>
    </div>
  );
}
