"use client";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";

export type LensImageProps = {
  src?: string;
  alt?: string;
  zoom?: number;
  /** Lens diameter in px. */
  size?: number;
  shape?: "circle" | "square";
  /** Wash the picture out so only the lens has color. */
  mute?: boolean;
  className?: string;
};

/** A magnifying glass over a picture. Works with the pointer, touch and the arrow keys. */
export function LensImage({ src = "/demo/10.webp", alt = "Painting", zoom = 2.4, size = 190, shape = "circle", mute = true, className = "" }: LensImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const x = useMotionValue(50), y = useMotionValue(50);
  const sx = useSpring(x, { stiffness: 350, damping: 30 }), sy = useSpring(y, { stiffness: 350, damping: 30 });
  const r = useSpring(0, { stiffness: 260, damping: 22 });
  const show = (v: boolean) => { setOn(v); r.set(v ? size / 2 : 0); };
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const move = (e: React.PointerEvent) => { const b = ref.current!.getBoundingClientRect(); x.set(clamp(((e.clientX - b.left) / b.width) * 100)); y.set(clamp(((e.clientY - b.top) / b.height) * 100)); if (!on) { sx.jump(x.get()); sy.jump(y.get()); show(true); } };
  const origin = useMotionTemplate`${sx}% ${sy}%`;
  const circle = useMotionTemplate`circle(${r}px at ${sx}% ${sy}%)`;
  const right = useTransform(sx, (v) => 100 - v), bottom = useTransform(sy, (v) => 100 - v);
  const square = useMotionTemplate`inset(calc(${sy}% - ${r}px) calc(${right}% - ${r}px) calc(${bottom}% - ${r}px) calc(${sx}% - ${r}px) round 24px)`;
  return (
    <div
      ref={ref} tabIndex={0} role="img" aria-label={`${alt}. Use the arrow keys to magnify.`}
      onPointerMove={move} onPointerDown={move} onPointerLeave={() => show(false)} onBlur={() => show(false)}
      onKeyDown={(e) => {
        const d = { ArrowRight: [6, 0], ArrowLeft: [-6, 0], ArrowDown: [0, 6], ArrowUp: [0, -6] }[e.key];
        if (!d) return;
        e.preventDefault(); if (!on) show(true);
        x.set(clamp(x.get() + d[0])); y.set(clamp(y.get() + d[1]));
      }}
      className={`relative aspect-[4/3] w-full max-w-2xl cursor-none touch-none overflow-hidden rounded-[var(--twirl-radius,16px)] ${className}`}
    >
      <img src={src} alt="" draggable={false} className={`h-full w-full object-cover transition duration-500 ${on && mute ? "brightness-75 grayscale" : ""}`} />
      <motion.div aria-hidden className="absolute inset-0" style={{ clipPath: shape === "circle" ? circle : square }}>
        <motion.img src={src} alt="" draggable={false} className="h-full w-full object-cover" style={{ scale: zoom, transformOrigin: origin }} />
      </motion.div>
    </div>
  );
}
