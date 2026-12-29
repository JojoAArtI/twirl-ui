"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type Status = "idle" | "loading" | "success" | "error";

export type StatusButtonProps = {
  /** Return a promise. Resolving shows success, throwing shows the error. */
  onAction?: () => Promise<unknown>;
  /** Set it to drive the button yourself. */
  status?: Status;
  labels?: Partial<Record<Status, string>>;
  /** Demo result when no onAction is given. */
  outcome?: "success" | "error";
  /** Seconds before it returns to idle. */
  resetAfter?: number;
  className?: string;
};

const TEXT: Record<Status, string> = { idle: "Send invoice", loading: "Sending", success: "Sent", error: "Try again" };
const TONE: Record<Status, string> = { idle: "var(--twirl-fg,#1a1a1a)", loading: "var(--twirl-fg,#1a1a1a)", success: "var(--twirl-accent-3,#1f7a52)", error: "var(--twirl-accent,#ff5a1f)" };
const spring = { type: "spring", stiffness: 420, damping: 30 } as const;

/** One button that carries the whole request: ask, wait, done or failed. */
export function StatusButton({ onAction, status, labels, outcome = "success", resetAfter = 2, className = "" }: StatusButtonProps) {
  const [own, setOwn] = useState<Status>("idle");
  const alive = useRef(true), timer = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); }; }, []);
  const now = status ?? own;
  const click = async () => {
    if (now === "loading") return;
    clearTimeout(timer.current);
    setOwn("loading");
    let end: Status = "success";
    try { await (onAction?.() ?? new Promise((ok, no) => setTimeout(outcome === "error" ? no : ok, 1600))); } catch { end = "error"; }
    if (!alive.current) return;
    setOwn(end);
    timer.current = window.setTimeout(() => setOwn("idle"), resetAfter * 1000);
  };
  return (
    <motion.button
      layout type="button" onClick={click} aria-busy={now === "loading"}
      initial={false}
      animate={{ backgroundColor: TONE[now], x: now === "error" ? [0, -9, 8, -6, 4, 0] : 0 }}
      transition={{ layout: spring, backgroundColor: { duration: 0.3 }, x: { duration: 0.45 } }}
      style={{ borderRadius: 999 }}
      className={`inline-flex h-16 items-center justify-center overflow-hidden px-8 font-semibold ${now === "error" ? "text-[var(--twirl-ink,#1a1a1a)]" : now === "success" ? "text-white" : "text-[var(--twirl-bg,#f6f6f6)]"} ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {now !== "idle" && (
          <motion.svg key={now} layout aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-3 shrink-0" initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.3 }} transition={spring}>
            {now === "loading" ? (
              <motion.path d="M12 3a9 9 0 1 1-9 9" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} style={{ originX: "12px", originY: "12px", transformBox: "view-box" }} />
            ) : (
              <motion.path d={now === "success" ? "M4 13l5 5L20 6" : "M12 5v9M12 19v.01"} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.1 }} />
            )}
          </motion.svg>
        )}
        <motion.span key={`t-${now}`} layout="position" aria-live="polite" initial={{ opacity: 0, y: 14, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -14, filter: "blur(4px)" }} transition={{ duration: 0.25 }}>{labels?.[now] ?? TEXT[now]}</motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
