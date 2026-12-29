"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

export type Notice = { id: string; title: string; text: string; time?: string; color?: string; ink?: string; onOpen?: () => void };
export type NotificationStackProps = {
  notices?: Notice[];
  onDismiss?: (notice: Notice) => void;
  /** Start with every card visible. */
  defaultOpen?: boolean;
  emptyText?: string;
  className?: string;
};

const INK = "var(--twirl-ink,#1a1a1a)", PAPER = "var(--twirl-paper,#f6f6f6)";
const DEMO: Notice[] = [
  { id: "1", title: "Your build is live", text: "Twelve seconds. A new record.", time: "now", color: "var(--twirl-accent,#ff5a1f)", ink: INK },
  { id: "2", title: "Mia left a note", text: "Can the dog be bigger?", time: "4 min", color: "var(--twirl-accent-2,#2440ff)", ink: PAPER },
  { id: "3", title: "Rain at six", text: "Take the long way home anyway.", time: "1 h", color: "var(--twirl-accent-3,#1f7a52)", ink: PAPER },
  { id: "4", title: "Invoice paid", text: "The nice kind of email.", time: "3 h", color: INK, ink: PAPER },
];
const CARD = 108, GAP = 10, PEEK = 16;
const spring = { type: "spring", stiffness: 330, damping: 29 } as const;

/** Notices piled like cards. Tap to fan them out, throw one sideways to be done with it. */
export function NotificationStack({ notices = DEMO, onDismiss, defaultOpen = false, emptyText = "All quiet", className = "" }: NotificationStackProps) {
  const [gone, setGone] = useState<string[]>([]), [open, setOpen] = useState(defaultOpen), [way, setWay] = useState(1);
  const reduced = useReducedMotion(), list = notices.filter((n) => !gone.includes(n.id)), wide = open && list.length > 1;
  const drop = (n: Notice, dir = 1) => { setWay(dir); setGone((g) => [...g, n.id]); onDismiss?.(n); if (list.length <= 2) setOpen(false); };
  const height = !list.length ? CARD : wide ? list.length * (CARD + GAP) - GAP : CARD + Math.min(list.length - 1, 2) * PEEK;

  return (
    <div className={`w-full max-w-md ${className}`}>
      <div className="mb-4 flex h-10 items-center justify-between text-[var(--twirl-fg,#1a1a1a)]">
        <p aria-live="polite" className="text-2xl font-extrabold tracking-[-0.035em]">{list.length ? `${list.length} new` : ""}</p>
        {list.length > 1 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full bg-[var(--twirl-fg,#1a1a1a)] px-4 py-2 text-base font-bold text-[var(--twirl-bg,#f6f6f6)] transition active:scale-95">{open ? "Stack up" : "Fan out"}</button>}
      </div>
      <motion.ul className="relative" initial={false} animate={{ height }} transition={reduced ? { duration: 0 } : spring}>
        <AnimatePresence initial={false} custom={way}>
          {list.map((n, i) => (
            <motion.li
              key={n.id} custom={way} aria-hidden={!wide && i > 0} inert={!wide && i > 0}
              drag="x" dragSnapToOrigin dragElastic={0.9} dragConstraints={{ left: 0, right: 0 }} whileDrag={{ scale: 1.03 }}
              onDragEnd={(_, d) => { if (Math.abs(d.offset.x) > 130 || Math.abs(d.velocity.x) > 650) drop(n, Math.sign(d.offset.x || d.velocity.x)); }}
              onTap={(e) => { if ((e.target as Element).closest("button")) return; if (!wide && list.length > 1) setOpen(true); else n.onOpen?.(); }}
              className="absolute inset-x-0 top-0 flex cursor-grab touch-pan-y select-none items-center gap-4 rounded-[30px] pl-7 pr-4 active:cursor-grabbing"
              style={{ height: CARD, zIndex: list.length - i, background: n.color ?? INK, color: n.ink ?? PAPER, transformOrigin: "50% 100%" }}
              variants={{ out: (dir: number) => (reduced ? { opacity: 0 } : { x: dir * 620, rotate: dir * 14, opacity: 0, transition: { duration: 0.34, ease: [0.5, 0, 0.9, 0.6] } }) }}
              initial={reduced ? false : { opacity: 0, y: 60, scale: 0.8 }}
              animate={{ y: wide ? i * (CARD + GAP) : Math.min(i, 3) * PEEK, scale: wide ? 1 : 1 - Math.min(i, 3) * 0.055, opacity: wide || i < 3 ? 1 : 0, rotate: 0 }}
              exit="out" transition={reduced ? { duration: 0 } : { ...spring, delay: wide ? i * 0.035 : 0 }}
            >
              <div className="min-w-0 flex-1"><p className="truncate text-2xl font-extrabold leading-tight tracking-[-0.035em]">{n.title}</p><p className="mt-0.5 truncate text-base font-medium opacity-85">{n.text}</p></div>
              {n.time && <span className="shrink-0 text-base font-medium opacity-75">{n.time}</span>}
              <button type="button" aria-label={`Dismiss ${n.title}`} onPointerDownCapture={(e) => e.stopPropagation()} onClick={() => drop(n)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:rotate-90 hover:bg-white/20"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
            </motion.li>
          ))}
        </AnimatePresence>
        {!list.length && (
          <motion.li className="absolute inset-0 flex items-center justify-between text-[var(--twirl-fg,#1a1a1a)]" initial={reduced ? false : { opacity: 0, y: 24, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ ...spring, delay: 0.18 }}>
            <span className="text-5xl font-extrabold tracking-[-0.05em]">{emptyText}</span>
            <button type="button" onClick={() => setGone([])} className="rounded-full bg-[var(--twirl-fg,#1a1a1a)] px-4 py-2 text-base font-bold text-[var(--twirl-bg,#f6f6f6)] transition active:scale-95">Bring back</button>
          </motion.li>
        )}
      </motion.ul>
    </div>
  );
}
