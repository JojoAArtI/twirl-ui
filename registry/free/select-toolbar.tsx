"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

export type SelectToolbarProps = {
  /** Any text. Select part of it to get the toolbar. */
  children?: React.ReactNode;
  /** Selects this phrase by itself the first time it is seen. */
  phrase?: string;
  color?: string;
  /** Adds an Ask button. */
  onAsk?: (text: string) => void;
  /** Replaces the default buttons. */
  actions?: { label: string; onSelect: (text: string) => void }[];
  className?: string;
};

type Box = { x: number; y: number; w: number; h: number };

/** The range that covers `phrase`, even when it runs through bold or links. */
function find(root: Node, phrase: string) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes: [Text, number][] = [];
  let all = "";
  while (walk.nextNode()) { nodes.push([walk.currentNode as Text, all.length]); all += (walk.currentNode as Text).data; }
  const from = all.indexOf(phrase);
  if (!phrase || from < 0) return null;
  const spot = (at: number) => { const [n, start] = nodes.filter(([, s]) => s < at || s === 0).pop()!; return [n, at - start] as const; };
  return (count: number) => { const r = document.createRange(); r.setStart(...spot(from)); r.setEnd(...spot(from + count)); return r; };
}
/** The text position under a point, in every engine. */
function caret(x: number, y: number) {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const p = d.caretPositionFromPoint?.(x, y);
  if (p) return [p.offsetNode, p.offset] as const;
  const r = document.caretRangeFromPoint?.(x, y);
  return r ? ([r.startContainer, r.startOffset] as const) : null;
}
const spring = { type: "spring", stiffness: 520, damping: 34 } as const;

/** Select text and the selection moves like something physical: soft edges, handles to drag, and a toolbar on top. */
export function SelectToolbar({ children, phrase = "the part that matters", color = "var(--twirl-accent-2,#2440ff)", onAsk, actions, className = "" }: SelectToolbarProps) {
  const id = `sel${useId().replace(/\W/g, "")}`;
  const root = useRef<HTMLDivElement>(null), text = useRef<HTMLDivElement>(null), range = useRef<Range | null>(null), marks = useRef<Range[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]), [ready, setReady] = useState(false), [done, setDone] = useState("");
  const seen = useInView(root, { once: true, amount: 0.6 }), reduced = useReducedMotion();

  const measure = useCallback((r: Range | null) => {
    range.current = r;
    if (!r || r.collapsed || !root.current) return setBoxes([]);
    const o = root.current.getBoundingClientRect(), lines: Box[] = [];
    // One box per line, whatever inline tags the text is made of.
    for (const c of r.getClientRects()) {
      if (c.width < 1) continue;
      const b = { x: c.left - o.left, y: c.top - o.top, w: c.width, h: c.height }, last = lines[lines.length - 1];
      if (last && Math.abs(last.y + last.h / 2 - b.y - b.h / 2) < last.h / 2) { const right = Math.max(last.x + last.w, b.x + b.w); last.x = Math.min(last.x, b.x); last.w = right - last.x; } else lines.push(b);
    }
    setBoxes(lines);
  }, []);
  const clear = useCallback(() => { getSelection()?.removeAllRanges(); setReady(false); measure(null); }, [measure]);

  useEffect(() => {
    let held = false;
    const change = () => {
      const s = getSelection();
      if (!s?.rangeCount || !text.current?.contains(s.anchorNode) || !text.current.contains(s.focusNode)) { if (range.current && s?.rangeCount && !s.isCollapsed) { setReady(false); measure(null); } return; }
      if (s.isCollapsed) { setReady(false); return measure(null); }
      measure(s.getRangeAt(0).cloneRange());
      setReady(!held);
    };
    const down = (e: PointerEvent) => { held = true; if (!root.current?.contains(e.target as Node)) { setReady(false); measure(null); } };
    const up = () => { held = false; if (range.current) setReady(true); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && range.current) clear(); };
    const ro = new ResizeObserver(() => measure(range.current));
    ro.observe(root.current!);
    document.addEventListener("selectionchange", change); document.addEventListener("pointerdown", down); document.addEventListener("pointerup", up); document.addEventListener("keydown", key);
    return () => { ro.disconnect(); document.removeEventListener("selectionchange", change); document.removeEventListener("pointerdown", down); document.removeEventListener("pointerup", up); document.removeEventListener("keydown", key); (CSS as { highlights?: Map<string, unknown> }).highlights?.delete(id); };
  }, [measure, clear, id]);

  // The opening move draws a range only. It never takes the reader's own selection.
  useEffect(() => {
    if (!seen || !text.current) return;
    const make = find(text.current, phrase);
    if (!make) return;
    let n = reduced ? phrase.length : 1, t = 0;
    const step = () => {
      if (!getSelection()?.isCollapsed && getSelection()?.rangeCount) return;
      measure(make(n));
      if (n >= phrase.length) { setReady(true); return; }
      n++; t = window.setTimeout(step, 28);
    };
    t = window.setTimeout(step, 600);
    return () => clearTimeout(t);
  }, [seen, phrase, reduced, measure]);

  const drag = (end: boolean) => (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !range.current) return;
    // The finger holds the knob, so read the text beside it.
    const h = boxes[0]?.h ?? 20, at = caret(e.clientX, e.clientY + (end ? -h * 0.7 : h * 0.7));
    if (!at || !text.current?.contains(at[0])) return;
    const r = range.current.cloneRange();
    if (end) r.setEnd(...at); else r.setStart(...at);
    if (!r.collapsed) measure(r);
  };
  const say = (word: string) => { setDone(word); setTimeout(() => { setDone(""); clear(); }, 900); };
  const picked = () => range.current?.toString() ?? "";
  const list = actions ?? [
    { label: "Copy", onSelect: async (t: string) => { try { await navigator.clipboard.writeText(t); say("Copied"); } catch { say("Could not copy"); } } },
    { label: "Highlight", onSelect: () => {
      const css = CSS as unknown as { highlights?: Map<string, unknown> }, H = (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
      if (!css.highlights || !H || !range.current) return say("Not supported here");
      marks.current.push(range.current.cloneRange()); css.highlights.set(id, new H(...marks.current)); clear();
    } },
    ...(onAsk ? [{ label: "Ask", onSelect: (t: string) => { onAsk(t); clear(); } }] : []),
  ];
  const first = boxes[0], last = boxes[boxes.length - 1], width = root.current?.clientWidth ?? 0;
  const middle = first ? Math.min(Math.max(first.x + first.w / 2, 116), Math.max(width - 116, 116)) : 0;
  const knob = "absolute z-10 grid h-9 w-9 cursor-ew-resize touch-none place-items-center";

  return (
    <div ref={root} className={`relative w-full max-w-2xl text-2xl font-medium leading-[1.55] tracking-[-0.025em] text-[var(--twirl-fg,#1a1a1a)] md:text-3xl md:leading-[1.55] ${className}`}>
      <style>{`.${id} ::selection,.${id}::selection{background:transparent}::highlight(${id}){background:var(--twirl-accent,#ff5a1f);color:var(--twirl-ink,#1a1a1a)}`}</style>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {boxes.map((b, i) => <motion.span key={i} className="absolute left-0 top-0 rounded-[7px]" style={{ background: `color-mix(in oklab, ${color} 26%, transparent)` }} initial={{ x: b.x, y: b.y, width: 0, height: b.h, opacity: 1 }} animate={{ x: b.x, y: b.y, width: b.w, height: b.h, opacity: 1 }} exit={{ opacity: 0 }} transition={reduced ? { duration: 0 } : spring} />)}
        </AnimatePresence>
      </div>
      <div ref={text} className={`${id} relative`}>{children ?? <p>Most of a page is only there to hold up <strong>the part that matters</strong>. Find it, take it with you, and let the rest go. Try it here: drag across any of these words.</p>}</div>
      {first && last && [false, true].map((end) => {
        const x = end ? last.x + last.w : first.x, y = end ? last.y : first.y, h = end ? last.h : first.h;
        return (
          <motion.span key={String(end)} aria-hidden className="absolute left-0 top-0 z-10" style={{ color }} initial={false} animate={{ x, y }} transition={reduced ? { duration: 0 } : spring}>
            <span className="absolute -left-px w-[3px] rounded-full bg-current" style={{ height: h }} />
            <span className={knob} style={{ left: -17, top: end ? h - 13 : -23 }} onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); getSelection()?.removeAllRanges(); e.currentTarget.setPointerCapture(e.pointerId); setReady(false); }} onPointerMove={drag(end)} onPointerUp={() => setReady(true)} onPointerCancel={() => setReady(true)}><i className="h-3.5 w-3.5 rounded-full bg-current" /></span>
          </motion.span>
        );
      })}
      <AnimatePresence>
        {ready && first && (
          <motion.div key="bar" role="toolbar" aria-label="Selected text" className="absolute left-0 top-0 z-20" initial={{ opacity: 0, x: middle, y: first.y - 48, scale: 0.6, filter: "blur(8px)" }} animate={{ opacity: 1, x: middle, y: first.y - 66, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0, y: first.y - 48, scale: 0.75, filter: "blur(6px)", transition: { duration: 0.14 } }} transition={spring}>
            <div className="flex w-max -translate-x-1/2 rounded-full bg-[var(--twirl-ink,#1a1a1a)] p-1 text-base font-bold tracking-[-0.01em] text-[var(--twirl-paper,#f6f6f6)] ring-1 ring-white/15">
              {done ? <span role="status" className="px-6 py-2">{done}</span> : list.map((a) => <button key={a.label} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => a.onSelect(picked())} className="rounded-full px-4 py-2 transition-colors hover:bg-white/15 focus-visible:bg-white/15">{a.label}</button>)}
            </div>
            <i aria-hidden className="absolute -bottom-1 -left-1.5 h-3 w-3 rotate-45 bg-[var(--twirl-ink,#1a1a1a)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
