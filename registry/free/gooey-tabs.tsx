"use client";
import { motion } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";

export type GooeyTabsProps = {
  tabs?: string[];
  /** Selected index. Leave out to let the tabs keep it themselves. */
  value?: number;
  onChange?: (index: number) => void;
  color?: string;
  /** How sticky the ink is: the blur of the melt, in px. */
  goo?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZES = { sm: "h-10 px-5 text-sm", md: "h-12 px-4 text-base sm:h-14 sm:px-7 sm:text-lg", lg: "h-14 px-5 text-xl sm:h-20 sm:px-10 sm:text-3xl" };

/** Tabs where the highlight is a drop of ink: it stretches, thins and snaps to the next one. */
export function GooeyTabs({ tabs = ["Shape", "Color", "Motion", "Sound"], value, onChange, color = "var(--twirl-accent,#ff5a1f)", goo = 9, size = "md", className = "" }: GooeyTabsProps) {
  const [own, setOwn] = useState(0);
  const i = Math.min(value ?? own, tabs.length - 1);
  const list = useRef<HTMLDivElement>(null), id = `goo${useId().replace(/\W/g, "")}`;
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const read = () => { const b = list.current!.children[i] as HTMLElement; setBox({ x: b.offsetLeft, w: b.offsetWidth }); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(list.current!);
    return () => ro.disconnect();
  }, [i, tabs.length, size]);
  const pick = (n: number) => { setOwn(n); onChange?.(n); };
  return (
    <div className={`relative isolate max-w-full overflow-x-auto rounded-full bg-[var(--twirl-bg,#f6f6f6)] p-2 [scrollbar-width:none] ${className}`}>
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id} x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={goo} /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" /><feComposite in="SourceGraphic" operator="over" /></filter></svg>
      <div className="relative">
        {box && (
          <div aria-hidden className="absolute inset-0 -z-10" style={{ filter: `url(#${id})`, color }}>
            {/* The quick drop leads, the slow ones trail. The filter fuses them into one neck of ink. */}
            {[[520, 34, 0], [210, 25, 4], [110, 19, 10]].map(([stiffness, damping, inset], k) => (
              <motion.span key={k} className="absolute rounded-full bg-current" style={{ top: inset, bottom: inset }} initial={false} animate={{ left: box.x + inset, width: Math.max(box.w - inset * 2, 8) }} transition={{ type: "spring", stiffness, damping }} />
            ))}
          </div>
        )}
        <div ref={list} role="tablist" className="flex">
          {tabs.map((t, n) => (
            <button
              key={t} role="tab" type="button" aria-selected={n === i} tabIndex={n === i ? 0 : -1}
              onClick={() => pick(n)}
              onKeyDown={(e) => {
                const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                if (!d) return;
                e.preventDefault();
                const to = (n + d + tabs.length) % tabs.length;
                pick(to); (list.current!.children[to] as HTMLElement).focus();
              }}
              className={`relative rounded-full font-bold tracking-[-0.02em] transition-colors duration-300 ${SIZES[size]} ${n === i ? "text-[var(--twirl-ink,#1a1a1a)]" : "text-[var(--twirl-muted,#666)] hover:text-[var(--twirl-fg,#1a1a1a)]"}`}
            >{t}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
