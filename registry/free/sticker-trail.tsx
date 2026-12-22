"use client";
import { motion } from "motion/react";
import { useRef, useState } from "react";

export type StickerTrailProps = {
  images?: string[];
  /** px the cursor travels before a sticker spawns. */
  threshold?: number;
  /** Sticker size in px. */
  size?: number;
  /** How far a sticker flies past the cursor, as a share of the last move. */
  overshoot?: number;
  title?: string;
  className?: string;
};

const IMGS = Array.from({ length: 12 }, (_, i) => `/demo/${String(i + 1).padStart(2, "0")}.webp`);
type Drop = { id: number; fx: number; fy: number; tx: number; ty: number; r: number; src: string };

/** Stickers pop out of the cursor, fling past it, then shrink away. */
export function StickerTrail({ images = IMGS, threshold = 100, size = 120, overshoot = 0.75, title = "Make a mess", className = "" }: StickerTrailProps) {
  const [drops, setDrops] = useState<Drop[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const n = useRef(0);
  function move(e: React.PointerEvent) {
    const b = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX - b.left, y: e.clientY - b.top };
    const l = last.current;
    if (!l) { last.current = p; return; }
    if (Math.hypot(p.x - l.x, p.y - l.y) < threshold) return;
    const id = n.current++;
    const d: Drop = { id, fx: l.x, fy: l.y, tx: p.x + (p.x - l.x) * overshoot, ty: p.y + (p.y - l.y) * overshoot, r: Math.random() * 50 - 25, src: images[id % images.length] };
    setDrops((all) => [...all.slice(-24), d]);
    last.current = p;
  }
  return (
    <section onPointerMove={move} onPointerLeave={() => (last.current = null)} className={`relative grid h-[560px] w-full place-items-center overflow-hidden bg-[var(--twirl-bg,#f1eee6)] ${className}`}>
      <h2 className="pointer-events-none select-none text-center font-serif text-6xl italic tracking-tight text-[var(--twirl-fg,#111)] md:text-8xl">{title}</h2>
      {drops.map((d) => (
        <motion.img
          key={d.id}
          src={d.src}
          alt=""
          className="pointer-events-none absolute left-0 top-0 rounded-2xl border-[5px] border-white object-cover shadow-[0_10px_30px_rgba(0,0,0,.25)]"
          style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, rotate: d.r }}
          initial={{ x: d.fx, y: d.fy, scale: 0 }}
          animate={{ x: d.tx, y: d.ty, scale: [0, 1, 1, 0] }}
          transition={{ x: { duration: 1, ease: [0.16, 1, 0.3, 1] }, y: { duration: 1, ease: [0.16, 1, 0.3, 1] }, scale: { duration: 1.8, times: [0, 0.55, 0.63, 1], ease: [[0.16, 1, 0.3, 1], "linear", [0.65, 0, 0.35, 1]] } }}
          onAnimationComplete={() => setDrops((all) => all.filter((x) => x.id !== d.id))}
        />
      ))}
    </section>
  );
}
