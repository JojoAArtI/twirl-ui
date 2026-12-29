"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

export type MorphMenuProps = {
  items?: { label: string; href?: string; note?: string }[];
  label?: string;
  /** Corner the panel grows from. */
  align?: "left" | "center" | "right";
  /** Spring stiffness. */
  stiffness?: number;
  className?: string;
};

const ITEMS = [{ label: "Work", note: "24" }, { label: "Studio", note: "Since 2019" }, { label: "Journal", note: "New" }, { label: "Contact", note: "Say hi" }];

/** The button does not open a menu, it becomes the menu. */
export function MorphMenu({ items = ITEMS, label = "Menu", align = "center", stiffness = 320, className = "" }: MorphMenuProps) {
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), id = useId();
  const close = (focus?: boolean) => { setOpen(false); setHot(null); if (focus) requestAnimationFrame(() => trigger.current?.focus()); };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", out);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", out); };
  }, [open]);
  const spring = { type: "spring", stiffness, damping: 30 } as const;
  const side = { left: "left-0", center: "left-1/2 -translate-x-1/2", right: "right-0" }[align];
  return (
    <div ref={root} className={`relative h-14 w-36 ${className}`}>
      <div className={`absolute top-0 z-10 ${side}`}>
        <motion.div layout transition={spring} style={{ borderRadius: 28 }} className="overflow-hidden bg-[var(--twirl-fg,#1a1a1a)] text-[var(--twirl-bg,#f6f6f6)]">
          <motion.button ref={trigger} layout="position" transition={spring} type="button" aria-expanded={open} aria-controls={id} onClick={() => (open ? close() : setOpen(true))} className="flex h-14 w-full min-w-36 items-center justify-between gap-6 px-6 font-semibold focus-visible:-outline-offset-4!">
            {open ? "Close" : label}
            <motion.svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" animate={{ rotate: open ? 135 : 0 }} transition={spring}><path d="M8 2v12M2 8h12" /></motion.svg>
          </motion.button>
          <AnimatePresence mode="popLayout">
            {open && (
              <motion.nav id={id} aria-label={label} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="w-[min(320px,80vw)] px-3 pb-3" onPointerLeave={() => setHot(null)}>
                {items.map((it, i) => (
                  <motion.a
                    key={it.label} href={it.href ?? "#"}
                    onClick={(e) => { if (!it.href) e.preventDefault(); close(true); }}
                    onPointerEnter={() => setHot(i)} onFocus={() => setHot(i)}
                    initial={{ opacity: 0, y: 18, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 0.06 + i * 0.045, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative isolate flex items-baseline justify-between rounded-2xl px-3 py-2 transition-colors duration-200 ${hot === i ? "text-[var(--twirl-ink,#1a1a1a)]" : ""}`}
                  >
                    {hot === i && <motion.span layoutId={`${id}hot`} aria-hidden className="absolute inset-0 -z-10 bg-[var(--twirl-accent,#ff5a1f)]" style={{ borderRadius: 16 }} transition={spring} />}
                    <span className="text-3xl font-extrabold tracking-[-0.03em]">{it.label}</span>
                    <span className="text-sm opacity-70">{it.note}</span>
                  </motion.a>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
