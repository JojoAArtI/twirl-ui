"use client";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type FlapBoardProps = {
  /** Screens to cycle through. Use | for a line break. */
  messages?: string[];
  /** Characters per row. */
  columns?: number;
  /** Seconds each screen stays. */
  hold?: number;
  /** Milliseconds per flap. */
  flip?: number;
  /** Tile width in px. Shrinks to fit narrow screens. */
  size?: number;
  className?: string;
};

const SET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?&:-'";
const step = (from: string, to: string) => { const n = SET[(SET.indexOf(from) + 1) % SET.length]; return SET.includes(to) ? n : to; };

const css = `
.twirl-flap{position:relative;box-shadow:0 0 0 1px color-mix(in oklab,var(--twirl-paper,#f6f6f6) 16%,transparent);perspective:300px;background:var(--twirl-ink,#1a1a1a);color:var(--twirl-paper,#f6f6f6);border-radius:.14em;line-height:1.5em;height:1.5em;text-align:center;font-weight:700;container-type:inline-size}
.twirl-flap>span{position:absolute;inset:0;overflow:hidden;border-radius:inherit;background:inherit;backface-visibility:hidden}
.twirl-flap>.t{clip-path:inset(0 0 50% 0)}
.twirl-flap>.b{clip-path:inset(50% 0 0 0);filter:brightness(.88)}
.twirl-flap>.ft{animation:twirl-flap-t var(--f) ease-in both}
.twirl-flap>.fb{animation:twirl-flap-b var(--f) ease-out both}
.twirl-flap::after{content:"";position:absolute;inset:calc(50% - .5px) 0 auto;height:1px;background:rgba(0,0,0,.55)}
@keyframes twirl-flap-t{0%{transform:rotateX(0)}50%,100%{transform:rotateX(-90deg)}}
@keyframes twirl-flap-b{0%,50%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
@media (prefers-reduced-motion:reduce){.twirl-flap>.ft,.twirl-flap>.fb{animation:none}.twirl-flap>.ft{display:none}}`;

function Flap({ target, flip, delay }: { target: string; flip: number; delay: number }) {
  const [[old, now], set] = useState([" ", " "]);
  useEffect(() => {
    if (now === target) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(() => set(([, n]) => [n, still ? target : step(n, target)]), still ? 0 : old === now ? delay : flip);
    return () => clearTimeout(id);
  }, [old, now, target, flip, delay]);
  // Settle once the last flap has landed, so the next change waits for its turn in the wave.
  useEffect(() => {
    if (now !== target || old === now) return;
    const id = setTimeout(() => set([now, now]), flip);
    return () => clearTimeout(id);
  }, [old, now, target, flip]);
  return (
    <span className="twirl-flap" style={{ "--f": `${flip}ms` } as React.CSSProperties}>
      <span className="t">{now}</span>
      <span className="b">{old}</span>
      {old !== now && <span key={`t${now}`} className="t ft">{old}</span>}
      {old !== now && <span key={`b${now}`} className="b fb">{now}</span>}
    </span>
  );
}

/** A station departure board. Each tile flips through the alphabet until it lands on its letter. */
export function FlapBoard({ messages = ["Now boarding|platform nine", "Ship it today|sleep later", "Mind the gap|between frames"], columns = 14, hold = 3, flip = 55, size = 46, className = "" }: FlapBoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  const [i, setI] = useState(-1);
  useEffect(() => {
    if (!seen) return;
    const id = setTimeout(() => setI((n) => (n + 1) % messages.length), i < 0 ? 150 : hold * 1000 + flip * 26);
    return () => clearTimeout(id);
  }, [i, seen, messages.length, hold, flip]);
  const rows = Math.max(...messages.map((m) => m.split("|").length));
  const lines = (messages[i] ?? "").toUpperCase().split("|");
  return (
    <div ref={ref} role="img" aria-label={(messages[Math.max(i, 0)] ?? "").replaceAll("|", " ")} className={`w-full ${className}`} style={{ maxWidth: columns * (size + 4) }}>
      <style href="twirl-flap" precedence="default">{css}</style>
      <div aria-hidden className="grid gap-1 [container-type:inline-size]">
        {Array.from({ length: rows }, (_, r) => {
          const line = (lines[r] ?? "").slice(0, columns), pad = Math.floor((columns - line.length) / 2);
          return (
            <div key={r} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, fontSize: `calc(100cqw / ${columns} * .8)` }}>
              {Array.from({ length: columns }, (_, c) => <Flap key={c} target={line[c - pad] ?? " "} flip={flip} delay={c * 22 + r * 60} />)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
