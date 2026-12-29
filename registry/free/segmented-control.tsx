"use client";
import { animate, motion, useMotionTemplate, useReducedMotion, useMotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type SegmentOption<T extends string = string> = { value: T; label?: ReactNode; count?: number | string; color?: string; text?: string; disabled?: boolean };
export type SegmentedControlProps<T extends string = string> = {
  options?: SegmentOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  size?: "sm" | "md" | "lg";
  /** One color, or a new accent for every option. */
  tone?: "ink" | "colors";
  fullWidth?: boolean;
  "aria-label"?: string;
  className?: string;
};

const DAYS: SegmentOption[] = [{ value: "today", label: "Today" }, { value: "week", label: "Week", count: 3 }, { value: "month", label: "Month" }, { value: "forever", label: "Forever" }];
const INK = "var(--twirl-ink,#1a1a1a)", PAPER = "var(--twirl-paper,#f6f6f6)";
const TONES = [["var(--twirl-accent,#ff5a1f)", INK], ["var(--twirl-accent-2,#2440ff)", PAPER], ["var(--twirl-accent-3,#1f7a52)", PAPER], [INK, PAPER]];
const SIZE = { sm: "h-9 px-4 text-base", md: "h-12 px-3 text-base sm:h-14 sm:px-6 sm:text-xl", lg: "h-[72px] px-9 text-3xl" };

/** A switch whose pill stretches ahead of itself. Letters change color exactly where it passes. Drag it or use the arrow keys. */
export function SegmentedControl<T extends string = string>({ options = DAYS as SegmentOption<T>[], value, defaultValue, onChange, size = "md", tone = "colors", fullWidth = false, "aria-label": label = "View", className = "" }: SegmentedControlProps<T>) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value), now = value ?? own;
  const at = Math.max(0, options.findIndex((o) => o.value === now));
  const root = useRef<HTMLDivElement>(null), tabs = useRef<(HTMLButtonElement | null)[]>([]), last = useRef({ at, set: false }), held = useRef(false);
  const reduced = useReducedMotion();
  // Two edges, two springs: the one in front is stiffer.
  const [ahead, setAhead] = useState(true);
  const fast = { type: "spring", stiffness: 620, damping: 38 } as const, slow = { type: "spring", stiffness: 230, damping: 26 } as const;
  const left = useMotionValue(0), right = useMotionValue(0);
  const clip = useMotionTemplate`inset(0px ${right}px 0px ${left}px round 999px)`;
  const [bg, fg] = options[at]?.color ? [options[at].color!, options[at].text ?? PAPER] : tone === "ink" ? ["var(--twirl-fg,#1a1a1a)", "var(--twirl-bg,#f6f6f6)"] : TONES[at % 4];

  if (at !== last.current.at) { const next = at > last.current.at; last.current.at = at; if (next !== ahead) setAhead(next); }
  const place = useRef((_jump: boolean) => {});
  place.current = (jump) => {
    const el = tabs.current[at], box = root.current;
    if (!el || !box) return;
    const l = el.offsetLeft, r = box.clientWidth - l - el.offsetWidth;
    if (jump || reduced) { left.jump(l); right.jump(r); } else { animate(left, l, ahead ? slow : fast); animate(right, r, ahead ? fast : slow); }
  };
  useLayoutEffect(() => { place.current(!last.current.set); last.current.set = true; }, [at, ahead]);
  // Also runs once right after mounting, when the fonts and the layout are in.
  useLayoutEffect(() => {
    const watch = new ResizeObserver(() => place.current(true));
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, [options, size, fullWidth]);

  const pick = (i: number, focus = false) => {
    const o = options[i];
    if (!o || o.disabled) return;
    if (focus) tabs.current[i]?.focus();
    if (o.value !== now) { if (value === undefined) setOwn(o.value); onChange?.(o.value); }
  };
  const move = (step: number) => { for (let k = 1; k <= options.length; k++) { const i = (at + step * k + options.length * k) % options.length; if (!options[i].disabled) return pick(i, true); } };
  const face = (o: SegmentOption<T>) => <>{o.label ?? o.value}{o.count !== undefined && <span className="ml-2 inline-grid h-[1.35em] min-w-[1.35em] place-items-center rounded-full bg-current px-[.35em] text-[.68em]"><span style={{ color: "var(--seg-count)" }}>{o.count}</span></span>}</>;
  const cell = `flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-extrabold tracking-[-0.035em] ${SIZE[size]} ${fullWidth ? "min-w-0 flex-1" : ""}`;

  return (
    <div className={`max-w-full overflow-x-auto rounded-full p-1.5 [scrollbar-width:none] ${fullWidth ? "w-full" : "w-fit"} ${className}`} style={{ background: "color-mix(in oklab, var(--twirl-fg,#1a1a1a) 9%, transparent)" }}>
      <div
        ref={root} role="radiogroup" aria-label={label} className={`relative flex touch-pan-x select-none ${fullWidth ? "w-full" : "w-max"}`}
        onPointerDown={() => { held.current = true; }} onPointerUp={() => { held.current = false; }} onPointerLeave={() => { held.current = false; }}
        onPointerMove={(e) => { if (held.current && e.buttons) pick(tabs.current.findIndex((t) => { const b = t?.getBoundingClientRect(); return !!b && e.clientX >= b.left && e.clientX < b.right; })); }}
        onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } }}
      >
        {options.map((o, i) => (
          <button key={o.value} ref={(el) => { tabs.current[i] = el; }} type="button" role="radio" aria-checked={i === at} disabled={o.disabled} tabIndex={i === at ? 0 : -1} onClick={() => pick(i)} className={`${cell} text-[var(--twirl-fg,#1a1a1a)] transition-transform active:scale-95 disabled:opacity-35`} style={{ "--seg-count": "var(--twirl-bg,#f6f6f6)" } as React.CSSProperties}>{face(o)}</button>
        ))}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 flex transition-colors duration-300" style={{ clipPath: clip, background: bg, color: fg, "--seg-count": bg } as never}>
          {options.map((o) => <span key={o.value} className={cell}>{face(o)}</span>)}
        </motion.div>
      </div>
    </div>
  );
}
