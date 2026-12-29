"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

export type ReactionKey = "like" | "comment" | "repost" | "share";
export type ReactionState = { count: number; active?: boolean };
export type ReactionBarProps = {
  reactions?: Partial<Record<ReactionKey, ReactionState>>;
  /** Which buttons to show, in order. */
  actions?: ReactionKey[];
  onReact?: (key: ReactionKey, state: Required<ReactionState>) => void;
  /** Pieces thrown per tap. */
  burst?: number;
  className?: string;
};

const LOOK: Record<ReactionKey, { d: string; color: string; name: string; line?: boolean }> = {
  like: { name: "Like", color: "var(--twirl-accent,#ff5a1f)", d: "M12 5.6C13 3.8 14.8 2.6 17 2.6C20 2.6 22.5 4.8 22.5 8C22.5 12 20 15.5 12 21.5C4 15.5 1.5 12 1.5 8C1.5 4.8 4 2.6 7 2.6C9.2 2.6 11 3.8 12 5.6Z" },
  comment: { name: "Comment", color: "var(--twirl-accent-2,#2440ff)", d: "M12 2.5C18 2.5 22.5 6.4 22.5 11.2C22.5 16 18 19.9 12 19.9C10.9 19.9 9.8 19.8 8.8 19.5L3.4 22L4.4 17.2C2.6 15.7 1.5 13.6 1.5 11.2C1.5 6.4 6 2.5 12 2.5Z" },
  repost: { name: "Repost", color: "var(--twirl-accent-3,#1f7a52)", line: true, d: "M3.5 12V9.5A4 4 0 0 1 7.5 5.5H20M16 1.5L20 5.5L16 9.5M20.5 12V14.5A4 4 0 0 1 16.5 18.5H4M8 22.5L4 18.5L8 14.5" },
  share: { name: "Share", color: "#c93f9b", d: "M22 2L14.5 22L10.6 13.4L2 9.5Z" },
};
const START: Record<ReactionKey, ReactionState> = { like: { count: 1284 }, comment: { count: 96 }, repost: { count: 48 }, share: { count: 12 } };
const short = (n: number) => (n < 1e4 ? String(n) : new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n));
type Bit = { id: number; x: number; y: number; r: number; s: number; t: number };

function One({ k, state, onTap, burst }: { k: ReactionKey; state: Required<ReactionState>; onTap: () => void; burst: number }) {
  const { d, color, name, line } = LOOK[k], reduced = useReducedMotion();
  const [bits, setBits] = useState<Bit[]>([]), [tap, setTap] = useState(0), next = useRef(0), was = useRef(state.count), up = state.count >= was.current;
  was.current = state.count;
  const text = short(state.count);
  return (
    <button
      type="button" aria-pressed={state.active} aria-label={`${name}, ${state.count}`}
      onClick={() => {
        onTap(); setTap((n) => n + 1);
        if (state.active || reduced) return;
        setBits((b) => [...b, ...Array.from({ length: burst }, (_, i) => ({ id: next.current++, x: (i / Math.max(1, burst - 1) - 0.5) * 150 + (Math.random() - 0.5) * 30, y: -70 - Math.random() * 90, r: (Math.random() - 0.5) * 120, s: 0.35 + Math.random() * 0.6, t: 0.75 + Math.random() * 0.5 }))]);
      }}
      className="relative flex h-16 items-center gap-2.5 rounded-full px-3 text-2xl font-extrabold tabular-nums tracking-[-0.03em] sm:h-20 sm:px-6 sm:text-3xl"
    >
      <motion.span aria-hidden className="absolute inset-0 rounded-full" style={{ background: color }} initial={false} animate={{ scale: state.active ? 1 : 0.3, opacity: state.active ? 1 : 0 }} transition={{ type: "spring", stiffness: 480, damping: 24 }} />
      {bits.map((b) => (
        <motion.svg key={b.id} aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-1/2 top-1/2 z-10 -ml-4 -mt-4 h-8 w-8" style={{ color }} initial={{ x: 0, y: 0, scale: 0, rotate: 0 }} animate={{ x: b.x, y: [0, b.y, b.y + 130], scale: [0, b.s, b.s, 0], rotate: b.r }} transition={{ duration: b.t, x: { duration: b.t, ease: "easeOut" }, y: { duration: b.t, times: [0, 0.45, 1], ease: ["easeOut", "easeIn"] }, scale: { duration: b.t, times: [0, 0.2, 0.7, 1] } }} onAnimationComplete={() => setBits((l) => l.filter((x) => x.id !== b.id))}><path d={d} fill={line ? "none" : "currentColor"} stroke={line ? "currentColor" : "none"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></motion.svg>
      ))}
      <motion.svg key={tap} aria-hidden viewBox="0 0 24 24" className="relative h-7 w-7 overflow-visible sm:h-9 sm:w-9" initial={tap && !reduced ? { scale: 0.4, rotate: k === "repost" ? -180 : -22 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 520, damping: 13 }}><path d={d} fill={state.active && !line ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></motion.svg>
      <span aria-hidden className="relative flex">
        {[...text].map((c, i) => (
          // Keyed from the right, so only the digits that change will roll.
          <span key={text.length - i} className="relative inline-grid h-[1.1em] overflow-hidden leading-[1.1]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={c} initial={reduced ? false : { y: up ? "105%" : "-105%" }} animate={{ y: "0%" }} exit={reduced ? undefined : { y: up ? "-105%" : "105%" }} transition={{ type: "spring", stiffness: 420, damping: 30 }}>{c}</motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </button>
  );
}

/** Fat reaction buttons. A tap throws a handful of the same shape, rolls the number and fills the pill. */
export function ReactionBar({ reactions, actions = ["like", "comment", "repost"], onReact, burst = 7, className = "" }: ReactionBarProps) {
  const [all, setAll] = useState(() => ({ ...START, ...reactions }));
  return (
    <div role="group" aria-label="Reactions" className={`flex w-fit rounded-full bg-[var(--twirl-ink,#1a1a1a)] p-1.5 text-[var(--twirl-paper,#f6f6f6)] ring-1 ring-white/10 ${className}`}>
      {actions.map((k) => {
        const s = all[k], state = { count: s.count, active: !!s.active };
        return <One key={k} k={k} state={state} burst={burst} onTap={() => { const next = { count: s.count + (s.active ? -1 : 1), active: !s.active }; setAll((a) => ({ ...a, [k]: next })); onReact?.(k, next); }} />;
      })}
    </div>
  );
}
