"use client";
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type HoldButtonProps = {
  label?: string;
  holdingLabel?: string;
  doneLabel?: string;
  /** Seconds to hold before it counts. */
  duration?: number;
  color?: string;
  /** Go back to the start after this many seconds. 0 stays done. */
  resetAfter?: number;
  onConfirm?: () => void;
  className?: string;
};

const WAVE = "M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V400 H0 Z";

/** For actions you cannot take back: hold and it fills with ink, let go and it drains. */
export function HoldButton({ label = "Hold to delete", holdingLabel = "Keep holding", doneLabel = "Deleted", duration = 1.4, color = "var(--twirl-accent,#ff5a1f)", resetAfter = 2, onConfirm, className = "" }: HoldButtonProps) {
  const p = useMotionValue(0);
  const top = useTransform(p, [0, 1], ["104%", "-24%"]);
  const [phase, setPhase] = useState<"rest" | "holding" | "done">("rest");
  const run = useRef<ReturnType<typeof animate> | null>(null), timer = useRef(0);
  useEffect(() => () => { run.current?.stop(); clearTimeout(timer.current); }, []);
  const press = () => {
    if (phase !== "rest") return;
    setPhase("holding");
    run.current?.stop();
    run.current = animate(p, 1, {
      duration: duration * (1 - p.get()), ease: "linear",
      onComplete: () => {
        setPhase("done"); onConfirm?.();
        if (resetAfter) timer.current = window.setTimeout(() => { setPhase("rest"); animate(p, 0, { duration: 0.5 }); }, resetAfter * 1000);
      },
    });
  };
  const release = () => {
    if (phase !== "holding") return;
    run.current?.stop(); setPhase("rest");
    run.current = animate(p, 0, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
  };
  const text = { rest: label, holding: holdingLabel, done: doneLabel }[phase];
  return (
    <motion.button
      type="button"
      onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } }}
      onKeyUp={release} onBlur={release} onContextMenu={(e) => e.preventDefault()}
      animate={{ scale: phase === "holding" ? 0.95 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={`relative isolate inline-grid h-16 min-w-[220px] touch-none select-none place-items-center overflow-hidden rounded-full bg-[var(--twirl-fg,#1a1a1a)] px-10 font-semibold text-[var(--twirl-bg,#f6f6f6)] ${className}`}
    >
      <motion.span aria-hidden className="absolute inset-x-0 -z-10 h-[140%]" style={{ top, color }}>
        <svg viewBox="0 0 100 200" preserveAspectRatio="none" className="h-full w-[200%] animate-[twirl-hold_1.1s_linear_infinite]"><path d={WAVE} fill="currentColor" transform="scale(.5 1)" /></svg>
      </motion.span>
      <style href="twirl-hold" precedence="default">{"@keyframes twirl-hold{to{transform:translateX(-50%)}}"}</style>
      <span aria-live="polite" className="relative grid overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}><motion.span key={text} initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "-110%" }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>{text}</motion.span></AnimatePresence>
      </span>
    </motion.button>
  );
}
