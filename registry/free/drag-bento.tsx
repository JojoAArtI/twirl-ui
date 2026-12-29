"use client";
import { motion } from "motion/react";
import { useRef, useState, type ReactNode } from "react";

export type DragBentoProps = {
  /** Tiles. "wide" takes two columns, "tall" two rows, "big" both. */
  items?: { id: string; span?: "wide" | "tall" | "big"; content: ReactNode }[];
  gap?: number;
  /** Row height in px. */
  row?: number;
  /** Corner radius in px. */
  radius?: number;
  className?: string;
};

const SPAN = { wide: "col-span-2", tall: "row-span-2", big: "col-span-2 row-span-2" };
const pic = (n: string) => <img src={`/demo/${n}.webp`} alt="" draggable={false} className="h-full w-full object-cover" />;
const word = (big: string, small: string, tone: string) => <div className={`flex h-full flex-col justify-between p-5 ${tone}`}><span className="text-sm font-semibold opacity-70">{small}</span><span className="text-3xl font-extrabold leading-none tracking-[-0.04em] md:text-5xl">{big}</span></div>;
const ITEMS: NonNullable<DragBentoProps["items"]> = [
  { id: "a", span: "big", content: pic("06") },
  { id: "b", content: word("98%", "On time", "bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)]") },
  { id: "c", span: "tall", content: pic("12") },
  { id: "d", content: word("4.9", "Rating", "bg-[var(--twirl-fg,#1a1a1a)] text-[var(--twirl-bg,#f6f6f6)]") },
  { id: "e", content: pic("18") },
  { id: "f", span: "wide", content: word("Move me", "Drag any tile", "bg-[var(--twirl-accent-2,#2440ff)] text-white") },
  { id: "g", content: pic("22") },
];

/** A bento grid your visitors can rearrange. Drag a tile, or focus it and press the arrow keys. */
export function DragBento({ items = ITEMS, gap = 12, row = 140, radius = 24, className = "" }: DragBentoProps) {
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  const [held, setHeld] = useState<string | null>(null);
  const cells = useRef(new Map<string, HTMLElement>()), wait = useRef(0);
  const ids = [...order.filter((id) => items.some((i) => i.id === id)), ...items.filter((i) => !order.includes(i.id)).map((i) => i.id)];
  const move = (id: string, to: number) => {
    const next = ids.filter((x) => x !== id);
    next.splice(Math.max(0, Math.min(next.length, to)), 0, id);
    setOrder(next);
  };
  const over = (id: string, x: number, y: number) => {
    if (performance.now() < wait.current) return; // let the last swap settle first
    for (const [other, el] of cells.current) {
      const r = el.getBoundingClientRect();
      if (other !== id && x > r.left && x < r.right && y > r.top && y < r.bottom) { wait.current = performance.now() + 320; return move(id, ids.indexOf(other)); }
    }
  };
  return (
    <ul className={`grid w-full max-w-4xl list-none grid-flow-dense grid-cols-2 md:grid-cols-4 ${className}`} style={{ gap, gridAutoRows: row }}>
      {ids.map((id, i) => {
        const it = items.find((x) => x.id === id)!;
        return (
          <motion.li
            key={id} layout tabIndex={0} aria-label={`Tile ${i + 1} of ${ids.length}. Use the arrow keys to move it.`}
            ref={(el) => { if (el) cells.current.set(id, el); else cells.current.delete(id); }}
            drag dragSnapToOrigin dragElastic={1} dragMomentum={false}
            onDragStart={() => setHeld(id)}
            onDrag={(e) => { const p = e as PointerEvent; over(id, p.clientX, p.clientY); }}
            onDragEnd={() => setHeld(null)}
            onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); move(id, i + d); } }}
            whileDrag={{ scale: 1.05, rotate: 2, boxShadow: "0 24px 60px rgba(0,0,0,.28)" }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className={`relative cursor-grab touch-none select-none overflow-hidden bg-[var(--twirl-surface,#ebebeb)] active:cursor-grabbing ${it.span ? SPAN[it.span] : ""}`}
            style={{ borderRadius: radius, zIndex: held === id ? 10 : 1 }}
          >{it.content}</motion.li>
        );
      })}
    </ul>
  );
}
