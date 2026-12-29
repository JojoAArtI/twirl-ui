"use client";
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type UnfoldWindowProps = {
  src?: string;
  alt?: string;
  title?: string;
  /** Rows in the side panel, as [label, value]. */
  details?: [string, string][];
  /** Shows the voice note button. */
  audio?: boolean;
  /** Opens its own panels the first time it is seen. */
  demo?: boolean;
  /** Replaces the picture. */
  children?: React.ReactNode;
  className?: string;
};

const fold = { type: "spring", stiffness: 210, damping: 23, mass: 0.9 } as const;
const icon = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A picture window you can throw around. Details fold out of its side and a voice note drops from below. */
export function UnfoldWindow({ src = "/demo/13.webp", alt = "", title = "summer.jpg", details = [["Taken", "6 July, 18:40"], ["Where", "The long field"], ["Mood", "Unhurried"], ["Size", "2.4 MB"]], audio = true, demo = true, children, className = "" }: UnfoldWindowProps) {
  const [info, setInfo] = useState(false), [note, setNote] = useState(false), [playing, setPlaying] = useState(false);
  const area = useRef<HTMLDivElement>(null), touched = useRef(false);
  const seen = useInView(area, { once: true, amount: 0.5 }), reduced = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  // Swings like paper held at the top edge.
  const rotate = useSpring(useTransform(useVelocity(x), [-1800, 1800], reduced ? [0, 0] : [-9, 9], { clamp: true }), { stiffness: 220, damping: 14 });
  useEffect(() => {
    if (!demo || !seen) return;
    const run = [setTimeout(() => { if (!touched.current) setInfo(true); }, 700), setTimeout(() => { if (!touched.current && audio) { setNote(true); setPlaying(true); } }, 1500)];
    return () => run.forEach(clearTimeout);
  }, [demo, seen, audio]);

  const button = (on: boolean, label: string, act: () => void, path: React.ReactNode) => (
    <button type="button" aria-expanded={on} aria-label={label} onPointerDown={(e) => e.stopPropagation()} onClick={() => { touched.current = true; act(); }} className={`grid h-9 w-9 place-items-center rounded-full transition-colors ${on ? "bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)]" : "hover:bg-black/10 dark:hover:bg-white/10"}`}>
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" {...icon}>{path}</svg>
    </button>
  );
  return (
    <div ref={area} className={`grid w-full place-items-center p-4 text-[var(--twirl-fg,#1a1a1a)] ${className}`} style={{ perspective: 1400 }}>
      <motion.div layout drag dragSnapToOrigin dragTransition={{ bounceStiffness: 240, bounceDamping: 18 }} style={{ x, y, rotate }} transition={fold} className="flex cursor-grab touch-pan-y select-none flex-col items-center active:cursor-grabbing sm:flex-row sm:items-start">
        <motion.div layout transition={fold} className="relative z-10 w-[min(320px,82vw)]">
          <div className="relative z-10 overflow-hidden rounded-[22px] bg-[var(--twirl-surface,#ebebeb)] shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)] ring-1 ring-black/10 dark:ring-white/15">
            <div className="flex h-12 items-center gap-1 pl-4 pr-2">
              <p className="mr-auto truncate font-bold tracking-[-0.02em]">{title}</p>
              {audio && button(note, "Voice note", () => { setNote(!note); setPlaying(!note); }, <path d="M4 10v4M9 6v12M14 8v8M19 10v4" />)}
              {button(info, "Details", () => setInfo(!info), <path d="M12 11v6M12 7v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0" />)}
            </div>
            {children ?? <img src={src} alt={alt} draggable={false} className="aspect-[5/4] w-full object-cover" />}
          </div>
          <AnimatePresence initial={false}>
            {note && (
              <motion.div key="note" className="origin-top overflow-hidden" initial={{ height: 0, y: -40, rotateX: -70, opacity: 0 }} animate={{ height: "auto", y: 0, rotateX: 0, opacity: 1 }} exit={{ height: 0, y: -40, rotateX: -70, opacity: 0 }} transition={fold}>
                <div className="mt-3 flex h-14 items-center gap-3 rounded-[20px] bg-[var(--twirl-ink,#1a1a1a)] pl-2 pr-4 text-[var(--twirl-paper,#f6f6f6)] ring-1 ring-inset ring-white/10">
                  <button type="button" aria-label={playing ? "Pause" : "Play"} onPointerDown={(e) => e.stopPropagation()} onClick={() => setPlaying(!playing)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)]">
                    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">{playing ? <path d="M5 4h5v16H5zM14 4h5v16h-5z" /> : <path d="M7 3.5v17L21 12z" />}</svg>
                  </button>
                  <div aria-hidden className="flex h-8 flex-1 items-center gap-[3px]">
                    {Array.from({ length: 34 }, (_, i) => {
                      const h = 18 + 78 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31));
                      return (
                        <motion.i key={i} className="flex-1 rounded-full bg-current" initial={{ height: "8%" }} animate={{ height: `${h.toFixed(1)}%` }} transition={{ ...fold, delay: 0.12 + i * 0.012 }}>
                          <i className="block h-full w-full rounded-full bg-current" style={{ animation: "twirl-unfold-bar .7s ease-in-out infinite alternate", animationDelay: `${-((i * 137) % 700)}ms`, animationPlayState: playing && !reduced ? "running" : "paused" }} />
                        </motion.i>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        <AnimatePresence initial={false} mode="popLayout">
          {info && (
            <motion.dl key="info" layout className="z-0 mt-3 w-[min(320px,82vw)] origin-top rounded-[22px] bg-[var(--twirl-accent-2,#2440ff)] p-5 text-[var(--twirl-paper,#f6f6f6)] sm:ml-3 sm:mt-12 sm:w-56 sm:origin-left" initial={{ x: reduced ? 0 : "-60%", rotateY: reduced ? 0 : -80, opacity: 0 }} animate={{ x: 0, rotateY: 0, opacity: 1 }} exit={{ x: reduced ? 0 : "-60%", rotateY: reduced ? 0 : -80, opacity: 0 }} transition={fold}>
              {details.map(([k, v], i) => (
                <motion.div key={k} className="py-2" initial={{ opacity: 0, x: -28, filter: "blur(6px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} transition={{ ...fold, delay: 0.12 + i * 0.06 }}>
                  <dt className="text-sm opacity-75">{k}</dt><dd className="text-lg font-bold leading-tight tracking-[-0.02em]">{v}</dd>
                </motion.div>
              ))}
            </motion.dl>
          )}
        </AnimatePresence>
      </motion.div>
      <style href="twirl-unfold" precedence="default">{"@keyframes twirl-unfold-bar{from{transform:scaleY(.45)}to{transform:scaleY(1.1)}}"}</style>
    </div>
  );
}
