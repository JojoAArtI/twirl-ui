"use client";
import { animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type ProgressStep = { id: string; label: string; done?: boolean };
export type ProgressTrackerProps = {
  title?: string;
  doneTitle?: string;
  steps?: ProgressStep[];
  /** Ticks itself off until someone clicks. */
  autoPlay?: boolean;
  /** Milliseconds between automatic ticks. */
  interval?: number;
  color?: string;
  onChange?: (steps: ProgressStep[]) => void;
  className?: string;
};

const DEMO: ProgressStep[] = [{ id: "1", label: "Pick a name", done: true }, { id: "2", label: "Draw it badly" }, { id: "3", label: "Draw it better" }, { id: "4", label: "Show someone" }, { id: "5", label: "Ship it" }];

/** A checklist that fills up like a glass. Every tick pours a little more in and sets it rocking. */
export function ProgressTracker({ title = "Getting started", doneTitle = "All done", steps = DEMO, autoPlay = true, interval = 1700, color = "var(--twirl-accent,#ff5a1f)", onChange, className = "" }: ProgressTrackerProps) {
  const [list, setList] = useState(steps), touched = useRef(false), root = useRef<HTMLDivElement>(null), front = useRef<SVGPathElement>(null), back = useRef<SVGPathElement>(null);
  const seen = useInView(root, { amount: 0.4 }), reduced = useReducedMotion();
  const done = list.filter((s) => s.done).length, share = list.length ? done / list.length : 0, full = share === 1;
  const level = useMotionValue(share), rock = useMotionValue(0);
  useEffect(() => { setList(steps); }, [steps]);
  useEffect(() => {
    if (reduced) { level.set(share); return; }
    const a = animate(level, share, { type: "spring", stiffness: 60, damping: 11 }), b = animate(rock, [rock.get(), 1, 0], { duration: 3, times: [0, 0.12, 1], ease: "easeOut" });
    return () => { a.stop(); b.stop(); };
  }, [share, reduced, level, rock]);
  useAnimationFrame((t) => {
    if (!seen) return;
    const y = 104 - level.get() * 112, h = reduced ? 0 : 0.7 + rock.get() * 4.5;
    [back.current, front.current].forEach((p, k) => {
      let d = "M0 110";
      for (let x = 0; x <= 100; x += 4) d += `L${x} ${(y + Math.sin(x * 0.075 + t * (k ? 0.0032 : -0.0024) + k * 2) * h + Math.sin(x * 0.03 - t * 0.0021) * h * 0.6 - (k ? 0 : 1.2)).toFixed(2)}`;
      p?.setAttribute("d", `${d}L100 110Z`);
    });
  });
  const flip = (id: string) => setList((l) => { const next = l.map((s) => (s.id === id ? { ...s, done: !s.done } : s)); onChange?.(next); return next; });
  useEffect(() => {
    if (!autoPlay || !seen || touched.current) return;
    const t = setTimeout(() => { if (touched.current) return; const n = list.find((s) => !s.done); if (n) flip(n.id); else setList((l) => l.map((s, i) => ({ ...s, done: i === 0 }))); }, full ? interval * 2 : interval);
    return () => clearTimeout(t);
  }, [list, autoPlay, seen, interval, full]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={root} className={`relative isolate w-full max-w-md overflow-hidden rounded-[36px] bg-[var(--twirl-paper,#f6f6f6)] p-7 text-[var(--twirl-ink,#1a1a1a)] ${className}`}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 -z-10 h-full w-full"><path ref={back} fill={color} opacity=".4" /><path ref={front} fill={color} /></svg>
      <div className="flex items-end justify-between gap-4">
        <motion.p key={String(full)} className="text-4xl font-extrabold leading-none tracking-[-0.045em]" initial={reduced ? false : { y: 18, opacity: 0, filter: "blur(6px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}>{full ? doneTitle : title}</motion.p>
        <p aria-live="polite" className="shrink-0 text-2xl font-extrabold tabular-nums tracking-[-0.03em]"><motion.span key={done} className="inline-block" initial={reduced ? false : { scale: 1.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 14 }}>{done}</motion.span>/{list.length}</p>
      </div>
      <ul className="mt-6">
        {list.map((s, i) => (
          <li key={s.id}>
            <button type="button" role="checkbox" aria-checked={!!s.done} onClick={() => { touched.current = true; flip(s.id); }} className="flex w-full items-center gap-4 py-2 text-left text-2xl font-bold tracking-[-0.03em]">
              <motion.span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[3px] border-current" initial={false} animate={{ backgroundColor: s.done ? "rgba(26,26,26,1)" : "rgba(26,26,26,0)", scale: s.done && !reduced ? [1, 1.28, 1] : 1 }} transition={{ duration: 0.35 }}>
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--twirl-paper,#f6f6f6)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M4 13L10 18.5L20.5 6" initial={false} animate={{ pathLength: s.done ? 1 : 0, opacity: s.done ? 1 : 0 }} transition={{ duration: 0.28, delay: s.done ? 0.08 : 0, opacity: { duration: 0.05 } }} /></svg>
              </motion.span>
              <span className="relative">
                {s.label}
                <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute -inset-x-1 top-1/2 h-3 w-[calc(100%+8px)] -translate-y-1/2 overflow-visible" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><motion.path vectorEffect="non-scaling-stroke" d={i % 2 ? "M0 6C25 2 60 8 100 3" : "M0 4C30 8 65 2 100 6"} initial={false} animate={{ pathLength: s.done ? 1 : 0, opacity: s.done ? 1 : 0 }} transition={{ duration: 0.4, ease: [0.4, 0, 0.1, 1], opacity: { duration: 0.05 } }} /></svg>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
