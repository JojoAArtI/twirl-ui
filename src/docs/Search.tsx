import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { registry } from "../../registry/meta";
import { navigate } from "./lib";
import { Badge } from "./ui";

/** ⌘K / Ctrl+K / "/" command palette over the whole catalog. */
export function Search() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement, typing = /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);

  const hits = useMemo(() => {
    const t = q.toLowerCase().trim();
    if (!t) return registry;
    return registry
      .map((e) => ({ e, s: (e.title.toLowerCase().includes(t) ? 3 : 0) + (e.category.toLowerCase().includes(t) ? 2 : 0) + (e.description.toLowerCase().includes(t) ? 1 : 0) + (e.tier === t ? 2 : 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.e);
  }, [q]);
  const go = (n: number) => { const e = hits[n]; if (e) { setOpen(false); navigate(`/c/${e.name}`); } };

  return (
    <>
      <button onClick={() => setOpen(true)} className="label flex items-center gap-3 rounded-full bg-[var(--twirl-surface)] px-4 py-2 text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]">
        Search <kbd className="rounded border border-[var(--twirl-border)] px-1 font-mono text-[10px]">/</kbd>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[100] grid place-items-start bg-black/40 px-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Search components"
              className="mx-auto w-full max-w-xl overflow-hidden rounded-[var(--twirl-radius)] border border-[var(--twirl-border)] bg-[var(--twirl-bg)] shadow-2xl"
              initial={{ y: -20, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: -10, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                ref={input}
                value={q}
                onChange={(e) => { setQ(e.target.value); setI(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setI((n) => Math.min(hits.length - 1, n + 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setI((n) => Math.max(0, n - 1)); }
                  if (e.key === "Enter") go(i);
                }}
                aria-label="Search components"
                placeholder={`Search ${registry.length} components… try “loader”, “scroll”, “pro”`}
                className="w-full border-b border-[var(--twirl-border)] bg-transparent px-5 py-4 text-lg outline-none placeholder:text-[var(--twirl-muted)]"
              />
              <ul className="max-h-[50vh] overflow-y-auto p-2">
                {hits.map((e, n) => (
                  <li key={e.name}>
                    <button onPointerEnter={() => setI(n)} onClick={() => go(n)} className={`flex w-full items-center gap-3 rounded-[calc(var(--twirl-radius)-2px)] px-3 py-2.5 text-left ${n === i ? "bg-[var(--twirl-fg)] text-[var(--twirl-bg)]" : ""}`}>
                      <span className="flex-1">
                        <span className="font-medium">{e.title}</span>
                        <span className={`ml-2 text-xs ${n === i ? "opacity-60" : "text-[var(--twirl-muted)]"}`}>{e.category}</span>
                      </span>
                      <Badge tier={e.tier} />
                    </button>
                  </li>
                ))}
                {!hits.length && <li className="px-3 py-6 text-center text-sm text-[var(--twirl-muted)]">Nothing matches “{q}”.</li>}
              </ul>
              <p className="label flex gap-4 border-t border-[var(--twirl-border)] px-5 py-2.5 !text-xs text-[var(--twirl-muted)]"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
