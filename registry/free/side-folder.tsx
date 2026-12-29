"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useState } from "react";

export type SideFolderProps = {
  /** Up to four prints. */
  images?: string[];
  title?: string;
  note?: string;
  color?: string;
  ink?: string;
  onOpen?: () => void;
  className?: string;
};

const SHOTS = ["/demo/06.webp", "/demo/13.webp", "/demo/01.webp", "/demo/08.webp"];
const spring = { type: "spring", stiffness: 210, damping: 19 } as const;

/** A folder standing on its side. The cover swings open like a door and the prints fan out of it. */
export function SideFolder({ images = SHOTS, title = "Summer", note = "4 prints", color = "var(--twirl-accent,#ff5a1f)", ink = "var(--twirl-ink,#1a1a1a)", onOpen, className = "" }: SideFolderProps) {
  const [open, setOpen] = useState(false), reduced = useReducedMotion(), shots = images.slice(0, 4), mid = (shots.length - 1) / 2;
  const mx = useMotionValue(0), my = useMotionValue(0);
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], reduced ? [0, 0] : [-11, 11]), { stiffness: 160, damping: 18 }), tiltX = useSpring(useTransform(my, [-0.5, 0.5], reduced ? [0, 0] : [9, -9]), { stiffness: 160, damping: 18 });
  const set = (v: boolean) => { if (v && !open) onOpen?.(); setOpen(v); };
  return (
    <button
      type="button" aria-expanded={open} aria-label={`${title}, ${note}`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") set(true); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") { set(false); mx.set(0); my.set(0); } }}
      onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - b.left) / b.width - 0.5); my.set((e.clientY - b.top) / b.height - 0.5); }}
      onClick={(e) => { if (e.detail === 0 || matchMedia("(hover: none)").matches) set(!open); }}
      className={`relative block h-[400px] w-full max-w-[520px] rounded-[40px] ${className}`} style={{ perspective: 1300 }}
    >
      <motion.span className="absolute left-1/2 top-1/2 block h-[290px] w-[220px] [transform-style:preserve-3d]" style={{ x: "-50%", y: "-50%", rotateY: tiltY, rotateX: tiltX }}>
        <motion.span className="absolute inset-0 block [transform-style:preserve-3d]" initial={false} animate={{ x: open ? -64 : 0, rotate: open ? -3 : 0 }} transition={spring}>
          {/* Back board with its tab on the right edge. */}
          <span className="absolute inset-0 block rounded-[24px]" style={{ background: `color-mix(in oklab, ${color} 74%, #000)` }} />
          <span className="absolute -right-6 top-7 block h-24 w-12 rounded-r-[20px]" style={{ background: `color-mix(in oklab, ${color} 74%, #000)` }} />
          {shots.map((s, i) => (
            <motion.span
              key={s + i} className="absolute left-3 top-3 block h-[266px] w-[196px] overflow-hidden rounded-[16px] border-[6px] border-[var(--twirl-paper,#f6f6f6)] bg-[var(--twirl-paper,#f6f6f6)] shadow-[0_14px_30px_-12px_rgba(0,0,0,.55)]"
              style={{ transformOrigin: "0% 100%" }} initial={false}
              animate={open ? { x: 58 + i * 34, y: -10 + Math.abs(i - mid) * 5, rotate: (i - mid) * 11 + 7, z: 6 + i * 6, scale: 0.96 } : { x: 10 - i * 3, y: i * 2, rotate: 0, z: 1 + i, scale: 0.97 }}
              transition={reduced ? { duration: 0 } : { ...spring, damping: 16, delay: open ? 0.05 + (shots.length - 1 - i) * 0.05 : i * 0.03 }}
            ><img src={s} alt="" draggable={false} className="h-full w-full rounded-[10px] object-cover" /></motion.span>
          ))}
          <motion.span className="absolute inset-0 block origin-left [transform-style:preserve-3d]" initial={false} animate={{ rotateY: open ? -62 : 0, z: 34 }} transition={reduced ? { duration: 0 } : { ...spring, damping: 14 }}>
            <span className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] p-6 text-left" style={{ background: color, color: ink }}>
              <motion.span aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/35 to-transparent" initial={false} animate={{ opacity: open ? 1 : 0.12 }} />
              <svg aria-hidden viewBox="0 0 24 24" className="relative w-14" fill="currentColor"><path d="M12 1.5C13 8.5 15.5 11 22.5 12C15.5 13 13 15.5 12 22.5C11 15.5 8.5 13 1.5 12C8.5 11 11 8.5 12 1.5Z" /></svg>
              <span className="relative"><b className="block text-4xl font-extrabold leading-none tracking-[-0.05em]">{title}</b><span className="mt-2 block text-lg font-medium">{note}</span></span>
            </span>
          </motion.span>
        </motion.span>
      </motion.span>
    </button>
  );
}
