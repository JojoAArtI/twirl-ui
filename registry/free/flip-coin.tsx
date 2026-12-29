"use client";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useRef } from "react";

export type FlipCoinProps = {
  /** Picture on the front. */
  src?: string;
  alt?: string;
  /** Stamped around the back. */
  engraving?: string;
  metal?: "silver" | "gold" | "ink";
  /** Diameter in px. */
  size?: number;
  /** Edge in px. */
  thickness?: number;
  /** Flips by itself every so many seconds. 0 waits for you. */
  every?: number;
  /** Fires when the coin settles. */
  onLand?: (side: "front" | "back") => void;
  /** Shown in the middle of the back. */
  children?: React.ReactNode;
  className?: string;
};

const METAL = {
  silver: { light: "#ffffff", mid: "#c9cad4", dark: "#85879a", text: "#3b3c48" },
  gold: { light: "#fff6cf", mid: "#e6b84e", dark: "#96661a", text: "#5c3a08" },
  ink: { light: "#8d8d95", mid: "#2b2b30", dark: "#0c0c0f", text: "#f6f6f6" },
};
const LAYERS = 14;

/** A real coin: thick, metallic, lit from one side. Drag to spin it, let go and it lands on a face. */
export function FlipCoin({ src = "/demo/01.webp", alt = "", engraving = "heads you ship / tails you ship / ", metal = "silver", size = 280, thickness = 22, every = 3.2, onLand, children, className = "" }: FlipCoinProps) {
  const id = `coin${useId().replace(/\W/g, "")}`, m = METAL[metal];
  const ry = useMotionValue(0), rx = useMotionValue(0), lift = useMotionValue(0);
  const ref = useRef<HTMLButtonElement>(null), seen = useInView(ref, { amount: 0.5 }), reduced = useReducedMotion();
  const run = useRef<ReturnType<typeof animate> | null>(null), drag = useRef<{ x: number; y: number; from: number; moved: boolean } | null>(null), touched = useRef(false);
  // The light stays put while the metal turns, so the sheen slides over it.
  const angle = useTransform(ry, (v) => v * 1.6 + 30);
  const sheen = useMotionTemplate`conic-gradient(from ${angle}deg, ${m.light}, ${m.mid} 12%, ${m.dark} 22%, ${m.mid} 32%, ${m.light} 45%, ${m.mid} 58%, ${m.dark} 70%, ${m.mid} 84%, ${m.light})`;
  const shadow = useTransform(lift, [0, -90], [1, 0.55]), glare = useTransform(ry, (v) => 0.42 * Math.abs(Math.sin((v * Math.PI) / 180)) ** 1.5);

  const land = () => onLand?.(Math.abs(Math.round(ry.get() / 180)) % 2 ? "back" : "front");
  const flip = (turns = 5) => {
    run.current?.stop();
    const to = (Math.round(ry.get() / 180) + turns) * 180;
    if (reduced) { ry.set(to); land(); return; }
    run.current = animate(ry, to, { type: "spring", stiffness: 26, damping: 9.2, restDelta: 0.2, onComplete: land });
    animate(lift, [0, -90, 0], { duration: 1.05, ease: ["easeOut", "easeIn"], times: [0, 0.45, 1] });
    animate(rx, [0, 24, -8, 0], { duration: 1.3, ease: "easeInOut" });
  };
  const latest = useRef(flip); latest.current = flip;
  useEffect(() => {
    if (!every || !seen || reduced) return;
    const t = setInterval(() => { if (!touched.current) latest.current(); }, every * 1000);
    return () => clearInterval(t);
  }, [every, seen, reduced]);
  useEffect(() => () => run.current?.stop(), []);

  const face = "absolute inset-0 grid place-items-center overflow-hidden rounded-full [backface-visibility:hidden]";
  return (
    <button
      ref={ref} type="button" aria-label="Flip the coin"
      onPointerEnter={() => { touched.current = true; }} onPointerLeave={() => { touched.current = false; }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); run.current?.stop(); drag.current = { x: e.clientX, y: e.clientY, from: ry.get(), moved: false }; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 5) d.moved = true;
        ry.set(d.from + dx * 0.8); rx.set(Math.max(-35, Math.min(35, (d.y - e.clientY) * 0.3)));
      }}
      onPointerUp={() => {
        const d = drag.current; drag.current = null;
        if (!d?.moved) return;
        animate(rx, 0, { type: "spring", stiffness: 120, damping: 12 });
        run.current = animate(ry, ry.get(), { type: "inertia", velocity: ry.getVelocity() * 1.2, timeConstant: 420, modifyTarget: (v) => Math.round(v / 180) * 180, onComplete: land });
        ref.current!.dataset.spun = "1";
      }}
      onPointerCancel={() => { drag.current = null; }}
      onClick={(e) => { if (e.currentTarget.dataset.spun) { delete e.currentTarget.dataset.spun; return; } flip(); }}
      className={`relative grid cursor-grab touch-pan-y select-none place-items-center rounded-full active:cursor-grabbing ${className}`}
      style={{ width: size, height: size, perspective: size * 4.5 }}
    >
      <motion.span aria-hidden className="absolute -bottom-[16%] h-[9%] w-[70%] rounded-[50%] bg-black/35 blur-md" style={{ scale: shadow, opacity: shadow }} />
      <motion.span className="relative block h-full w-full [transform-style:preserve-3d]" style={{ rotateY: ry, rotateX: rx, y: lift }}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <span key={i} className="absolute inset-0 rounded-full" style={{ transform: `translateZ(${(i / (LAYERS - 1) - 0.5) * thickness}px)`, background: `linear-gradient(100deg, ${m.dark}, ${m.light} 28%, ${m.mid} 45%, ${m.dark} 62%, ${m.light} 80%, ${m.dark})` }} />
        ))}
        <motion.span className={face} style={{ z: thickness / 2 + 0.5, background: sheen }}>
          <img src={src} alt={alt} draggable={false} className="h-[92%] w-[92%] rounded-full object-cover object-top shadow-[inset_0_2px_8px_rgba(0,0,0,.4)]" />
          <motion.span className="absolute inset-0 bg-white" style={{ opacity: glare }} />
        </motion.span>
        <motion.span className={face} style={{ rotateY: 180, z: -thickness / 2 - 0.5, background: sheen, color: m.text }}>
          <motion.span className="absolute inset-[7%] rounded-full" style={{ background: `linear-gradient(135deg, ${m.light}66, ${m.dark}33)`, boxShadow: `inset 0 2px 5px ${m.dark}, inset 0 -2px 4px ${m.light}, 0 1px 1px ${m.light}` }} />
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
            <path id={id} d="M100 100m0 70a70 70 0 1 1 .01 0" fill="none" />
            <text fill="currentColor" fontSize="14.5" fontWeight="600"><textPath href={`#${id}`} textLength="432" lengthAdjust="spacing">{engraving}</textPath></text>
          </svg>
          {children ?? <svg viewBox="0 0 24 24" className="relative w-[30%]" fill="currentColor"><path d="M12 2.5C13 9 15 11 21.5 12C15 13 13 15 12 21.5C11 15 9 13 2.5 12C9 11 11 9 12 2.5Z" /></svg>}
        </motion.span>
      </motion.span>
    </button>
  );
}
