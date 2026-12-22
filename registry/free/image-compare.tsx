"use client";
import { useEffect, useRef, useState } from "react";

export type ImageCompareProps = {
  before?: string;
  after?: string;
  /** Start position, 0-100. */
  start?: number;
  labels?: boolean;
  vertical?: boolean;
  className?: string;
};

export function ImageCompare({ before = "/demo/21.webp", after = "/demo/03.webp", start = 50, labels = true, vertical = false, className = "" }: ImageCompareProps) {
  const [p, setP] = useState(start);
  useEffect(() => setP(start), [start]);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const r = box.current!.getBoundingClientRect();
    const v = vertical ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    setP(Math.max(0, Math.min(100, v * 100)));
  };
  return (
    <div
      ref={box}
      onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move}
      onPointerUp={() => (drag.current = false)}
      className={`relative aspect-[4/3] w-full max-w-2xl touch-none select-none overflow-hidden rounded-[var(--twirl-radius,6px)] ${vertical ? "cursor-row-resize" : "cursor-col-resize"} ${className}`}
    >
      <img src={after} alt="After" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <img src={before} alt="Before" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: vertical ? `inset(0 0 ${100 - p}% 0)` : `inset(0 ${100 - p}% 0 0)` }} />
      <div className={`absolute bg-white mix-blend-difference ${vertical ? "inset-x-0 h-px" : "inset-y-0 w-px"}`} style={vertical ? { top: `${p}%` } : { left: `${p}%` }} />
      <button
        role="slider"
        aria-label="Comparison position"
        aria-valuenow={Math.round(p)}
        aria-valuemin={0}
        aria-valuemax={100}
        onKeyDown={(e) => { if (/Arrow(Left|Up)/.test(e.key)) setP((v) => Math.max(0, v - 5)); if (/Arrow(Right|Down)/.test(e.key)) setP((v) => Math.min(100, v + 5)); }}
        className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] text-sm font-bold text-[var(--twirl-ink,#111)] shadow-lg"
        style={vertical ? { top: `${p}%`, left: "50%" } : { left: `${p}%`, top: "50%" }}
      >
        {vertical ? "↕" : "↔"}
      </button>
      {labels && (
        <>
          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white">Before</span>
          <span className={`absolute rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white ${vertical ? "bottom-3 left-3" : "right-3 top-3"}`}>After</span>
        </>
      )}
    </div>
  );
}
