"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type MorphCardProps = {
  items?: { title: string; note: string; image: string; body: string }[];
  /** Spring stiffness of the move. */
  stiffness?: number;
  /** Darkness behind the open card, 0-1. */
  dim?: number;
  className?: string;
};

const BODY = "The picture you clicked is the picture you are looking at. It never leaves the screen, it only changes size, so your eye never has to find its place again.";
const ITEMS = [
  { title: "River bank", note: "Room one", image: "/demo/02.webp", body: BODY },
  { title: "Cathedral, noon", note: "Room two", image: "/demo/09.webp", body: BODY },
  { title: "On the hill", note: "Room three", image: "/demo/14.webp", body: BODY },
];

/** Cards that grow into a dialog. Escape, the backdrop or the button sends them home. */
export function MorphCard({ items = ITEMS, stiffness = 300, dim = 0.5, className = "" }: MorphCardProps) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId(), from = useRef<HTMLElement | null>(null), close = useRef<HTMLButtonElement>(null);
  const spring = { type: "spring", stiffness, damping: 32 } as const;
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "Tab") { e.preventDefault(); close.current?.focus(); } // one control inside, so focus stays on it
    };
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus({ preventScroll: true });
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = was; from.current?.focus({ preventScroll: true }); };
  }, [open]);
  const it = open === null ? null : items[open];
  return (
    <div className={`grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-3 ${className}`}>
      {items.map((x, i) => (
        <button key={x.title} type="button" aria-haspopup="dialog" onClick={(e) => { from.current = e.currentTarget; setOpen(i); }} className="text-left">
          <motion.div layoutId={`${id}${i}`} transition={spring} className="relative overflow-hidden bg-[var(--twirl-bg,#f6f6f6)]" style={{ borderRadius: 20, zIndex: open === i ? 2 : 1 }}>
            <motion.img layoutId={`${id}${i}img`} transition={spring} src={x.image} alt="" className="aspect-[4/5] w-full object-cover" />
            <motion.div layoutId={`${id}${i}txt`} transition={spring} className="p-4">
              <p className="font-extrabold tracking-[-0.02em] text-[var(--twirl-fg,#1a1a1a)]">{x.title}</p>
              <p className="text-sm text-[var(--twirl-muted,#666)]">{x.note}</p>
            </motion.div>
          </motion.div>
        </button>
      ))}
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {it && (
            <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto p-4" onClick={() => setOpen(null)}>
              <motion.div aria-hidden className="fixed inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: dim }} exit={{ opacity: 0 }} />
              <motion.div role="dialog" aria-modal="true" aria-label={it.title} layoutId={`${id}${open}`} transition={spring} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-xl overflow-hidden bg-[var(--twirl-bg,#f6f6f6)]" style={{ borderRadius: 28 }}>
                <motion.img layoutId={`${id}${open}img`} transition={spring} src={it.image} alt="" className="aspect-[4/3] max-h-[55vh] w-full object-cover" />
                <motion.div layoutId={`${id}${open}txt`} transition={spring} className="px-7 pt-6">
                  <p className="text-4xl font-extrabold tracking-[-0.03em] text-[var(--twirl-fg,#1a1a1a)]">{it.title}</p>
                  <p className="text-[var(--twirl-muted,#666)]">{it.note}</p>
                </motion.div>
                <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="px-7 pb-8 pt-3 leading-relaxed text-[var(--twirl-fg,#1a1a1a)]">{it.body}</motion.p>
                <motion.button ref={close} type="button" aria-label="Close" onClick={() => setOpen(null)} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1, transition: { delay: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[var(--twirl-paper,#f6f6f6)] text-lg text-[var(--twirl-ink,#1a1a1a)]">✕</motion.button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
