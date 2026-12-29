"use client";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRef, useState } from "react";

export type SwipeDeckProps = {
  cards?: { title: string; note?: string; image: string }[];
  yes?: string;
  no?: string;
  /** Fires with the choice. The card then goes to the back of the deck. */
  onSwipe?: (index: number, liked: boolean) => void;
  /** How many cards peek out behind. */
  peek?: number;
  /** How far to drag before it counts, in px. */
  threshold?: number;
  className?: string;
};

const CARDS = [["Good dog", "01"], ["Open water", "08"], ["Sunflower path", "13"], ["Slow walk", "03"], ["Tall ships", "06"]].map(([title, n]) => ({ title, note: "Drag left or right", image: `/demo/${n}.webp` }));

function Card({ card, depth, yes, no, threshold, onDone, bind }: { card: NonNullable<SwipeDeckProps["cards"]>[number]; depth: number; yes: string; no: string; threshold: number; onDone: (liked: boolean) => void; bind: (throwIt: (liked: boolean) => void) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-22, 22]);
  const good = useTransform(x, [20, threshold], [0, 1]), bad = useTransform(x, [-threshold, -20], [1, 0]);
  const gone = useRef(false);
  const fling = (liked: boolean) => {
    if (gone.current) return;
    gone.current = true;
    animate(x, liked ? 620 : -620, { duration: 0.38, ease: [0.4, 0, 0.7, 1], onComplete: () => { onDone(liked); gone.current = false; x.set(0); } });
  };
  if (depth === 0) bind(fling);
  return (
    <motion.div
      drag={depth === 0 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.9}
      onDragEnd={(_, i) => { const power = i.offset.x + i.velocity.x * 0.25; if (Math.abs(power) > threshold) fling(power > 0); }}
      initial={false} animate={{ scale: 1 - depth * 0.06, y: depth * 22, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 26 }}
      style={{ x, rotate, zIndex: 20 - depth, borderRadius: 28 }}
      aria-hidden={depth > 0}
      className={`absolute inset-0 overflow-hidden bg-[var(--twirl-fg,#1a1a1a)] shadow-xl ${depth === 0 ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
    >
      <img src={card.image} alt={card.title} draggable={false} className="h-full w-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-6 pt-24 text-white">
        <p className="text-4xl font-extrabold tracking-[-0.03em]">{card.title}</p>
        {card.note && <p className="opacity-80">{card.note}</p>}
      </div>
      <motion.span aria-hidden style={{ opacity: good, rotate: -10 }} className="absolute left-5 top-6 rounded-full bg-[var(--twirl-accent,#ff5a1f)] px-5 py-2 text-xl font-extrabold text-[var(--twirl-ink,#1a1a1a)]">{yes}</motion.span>
      <motion.span aria-hidden style={{ opacity: bad, rotate: 10 }} className="absolute right-5 top-6 rounded-full bg-[var(--twirl-paper,#f6f6f6)] px-5 py-2 text-xl font-extrabold text-[var(--twirl-ink,#1a1a1a)]">{no}</motion.span>
    </motion.div>
  );
}

/** A deck you decide on one card at a time. Throw it, or use the buttons. */
export function SwipeDeck({ cards = CARDS, yes = "Keep", no = "Skip", onSwipe, peek = 2, threshold = 110, className = "" }: SwipeDeckProps) {
  const [top, setTop] = useState(0);
  const fling = useRef<(liked: boolean) => void>(() => {});
  const count = Math.min(peek + 1, cards.length);
  return (
    <div className={`w-full max-w-[300px] ${className}`}>
      <div className="relative aspect-[3/4]" style={{ marginBottom: peek * 22 + 20 }}>
        {Array.from({ length: count }, (_, d) => {
          const i = (top + d) % cards.length;
          return <Card key={i} card={cards[i]} depth={d} yes={yes} no={no} threshold={threshold} bind={(f) => (fling.current = f)} onDone={(liked) => { onSwipe?.(i, liked); setTop((t) => (t + 1) % cards.length); }} />;
        })}
      </div>
      <div className="flex justify-center gap-3">
        <button type="button" onClick={() => fling.current(false)} className="h-12 flex-1 rounded-full bg-[var(--twirl-bg,#f6f6f6)] font-semibold text-[var(--twirl-fg,#1a1a1a)] transition active:scale-95">{no}</button>
        <button type="button" onClick={() => fling.current(true)} className="h-12 flex-1 rounded-full bg-[var(--twirl-fg,#1a1a1a)] font-semibold text-[var(--twirl-bg,#f6f6f6)] transition active:scale-95">{yes}</button>
      </div>
      <p aria-live="polite" className="sr-only">{cards[top].title}</p>
    </div>
  );
}
