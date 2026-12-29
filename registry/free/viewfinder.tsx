"use client";
import { animate, AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

export type ViewfinderProps = {
  src?: string;
  alt?: string;
  zooms?: number[];
  grid?: boolean;
  /** Fires with the focus point (0-1) and the zoom of each shot. */
  onShot?: (shot: { x: number; y: number; zoom: number }) => void;
  className?: string;
};

type Shot = { id: number; x: number; y: number; zoom: number };
const spring = { type: "spring", stiffness: 260, damping: 24 } as const;

/** A camera for a picture you already have. Tap to focus, zoom in, press the shutter and the shot drops into the roll. */
export function Viewfinder({ src = "/demo/06.webp", alt = "", zooms = [1, 2, 4], grid = true, onShot, className = "" }: ViewfinderProps) {
  const [{ x, y }, aim] = useState({ x: 0.5, y: 0.42 });
  const [tap, setTap] = useState(0), [zoom, setZoom] = useState(zooms[0]), [shots, setShots] = useState<Shot[]>([]), [lines, setLines] = useState(grid), [firing, setFiring] = useState(false);
  const soft = useMotionValue(0), filter = useMotionTemplate`blur(${soft}px)`, reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null), busy = useRef(false);

  const focus = (fx: number, fy: number) => {
    aim({ x: Math.min(0.88, Math.max(0.12, fx)), y: Math.min(0.88, Math.max(0.12, fy)) }); setTap((n) => n + 1);
    if (!reduced) animate(soft, [0, 9, 3, 0], { duration: 0.7, times: [0, 0.25, 0.6, 1] });
  };
  const shoot = () => {
    if (busy.current) return;
    busy.current = true; setFiring(true);
    const shot = { id: Date.now(), x, y, zoom };
    setTimeout(() => { setShots((s) => [...s.slice(-3), shot]); setFiring(false); onShot?.({ x, y, zoom }); }, 130);
    setTimeout(() => { busy.current = false; }, 420);
  };
  const crop = (s: { x: number; y: number; zoom: number }) => ({ transformOrigin: `${s.x * 100}% ${s.y * 100}%`, scale: s.zoom });
  const chip = "grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-bold transition-colors";

  return (
    <div className={`w-full max-w-[360px] rounded-[40px] bg-[#0b0b0d] p-4 text-white ${className}`}>
      <div
        ref={stage} role="button" tabIndex={0} aria-label="Focus. Use the arrow keys to move the focus point"
        onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); focus((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); }}
        onKeyDown={(e) => { const d = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key]; if (d) { e.preventDefault(); focus(x + d[0], y + d[1]); } }}
        className="relative aspect-[4/5] cursor-crosshair overflow-hidden rounded-[28px] bg-black"
      >
        <motion.div className="absolute inset-0" style={{ filter }}><motion.img src={src} alt={alt} draggable={false} className="h-full w-full object-cover" initial={false} animate={{ scale: zoom }} transition={spring} style={{ transformOrigin: `${x * 100}% ${y * 100}%` }} /></motion.div>
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" initial={false} animate={{ opacity: lines ? 0.4 : 0 }}>
          {[1, 2].map((n) => <span key={n}><i className="absolute inset-y-0 w-px bg-white" style={{ left: `${n * 33.33}%` }} /><i className="absolute inset-x-0 h-px bg-white" style={{ top: `${n * 33.33}%` }} /></span>)}
        </motion.div>
        <motion.div aria-hidden className="pointer-events-none absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2" initial={false} animate={{ left: `${x * 100}%`, top: `${y * 100}%` }} transition={spring}>
          <motion.svg key={tap} viewBox="0 0 96 96" fill="none" stroke="var(--twirl-accent,#ff5a1f)" strokeWidth="3" strokeLinecap="round" initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: [0, 1, 0.35, 1] }} transition={{ ...spring, opacity: { duration: 0.6 } }}>
            <path d="M4 26V10a6 6 0 0 1 6-6h16M70 4h16a6 6 0 0 1 6 6v16M92 70v16a6 6 0 0 1-6 6H70M26 92H10a6 6 0 0 1-6-6V70" />
          </motion.svg>
        </motion.div>
        <motion.span aria-hidden className="pointer-events-none absolute inset-0 bg-black" initial={false} animate={{ opacity: firing ? 1 : 0 }} transition={{ duration: firing ? 0.05 : 0.18 }} />
        {/* The shot leaves the frame and lands on the roll. */}
        <AnimatePresence>
          {shots.slice(-1).map((s) => (
            <motion.div key={s.id} aria-hidden className="pointer-events-none absolute inset-0 origin-bottom-left overflow-hidden" initial={{ scale: 1, borderRadius: 28, opacity: 1 }} animate={reduced ? { opacity: 0 } : { scale: 0.14, x: 4, y: 88, borderRadius: 90, opacity: [1, 1, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.5, 0, 0.1, 1], opacity: { duration: 0.52, times: [0, 0.9, 1] } }}>
              <img src={src} alt="" className="h-full w-full object-cover" style={{ ...crop(s), transform: `scale(${s.zoom})` }} />
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="absolute inset-x-0 bottom-4 flex justify-center" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <div role="group" aria-label="Zoom" className="flex rounded-full bg-black/55 p-1">
            {zooms.map((z) => (
              <button key={z} type="button" aria-pressed={z === zoom} onClick={() => setZoom(z)} className={`relative h-9 min-w-11 rounded-full px-2 text-sm font-bold transition-colors ${z === zoom ? "text-[var(--twirl-ink,#1a1a1a)]" : "text-white"}`}>
                {z === zoom && <motion.span layoutId={`zoom${src}`} className="absolute inset-0 rounded-full bg-[var(--twirl-accent,#ff5a1f)]" transition={spring} />}
                <span className="relative">{z}x</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="relative h-14 w-14" aria-live="polite">
          <span className="sr-only">{shots.length ? "Shot saved" : ""}</span>
          <span className="absolute inset-0 rounded-2xl bg-white/10" />
          {shots.map((s, i) => (
            <motion.span key={s.id} className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-[#0b0b0d]" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1, rotate: (shots.length - 1 - i) * -9 }} transition={{ ...spring, delay: i === shots.length - 1 && !reduced ? 0.38 : 0 }}>
              <img src={src} alt="" className="h-full w-full object-cover" style={{ ...crop(s), transform: `scale(${s.zoom})` }} />
            </motion.span>
          ))}
        </div>
        <button type="button" aria-label="Take the shot" onClick={shoot} className="group grid h-[76px] w-[76px] place-items-center rounded-full border-4 border-white">
          <motion.span className="block h-14 w-14 rounded-full bg-white" animate={{ scale: firing ? 0.72 : 1 }} transition={{ type: "spring", stiffness: 700, damping: 20 }} />
        </button>
        <button type="button" aria-pressed={lines} aria-label="Grid" onClick={() => setLines((v) => !v)} className={`${chip} h-14 min-w-14 ${lines ? "bg-white text-black" : "bg-white/10"}`}><svg aria-hidden width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8"><path d="M7 1v18M13 1v18M1 7h18M1 13h18" /></svg></button>
      </div>
    </div>
  );
}
