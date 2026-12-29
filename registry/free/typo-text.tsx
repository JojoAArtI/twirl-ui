"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type TypoTextProps = {
  /** Write a slip and its fix as [wrong>right]. */
  text?: string;
  /** Milliseconds per letter. */
  speed?: number;
  /** Seconds the finished line stays. */
  hold?: number;
  loop?: boolean;
  /** Caret and selection color. */
  color?: string;
  className?: string;
};

type Mark = "" | "bad" | "pick" | "fixed";
const parse = (text: string) => (text.match(/\[[^\]]*\]|[^\s[]+|\s+/g) ?? []).map((t) => {
  const [first, fix] = t[0] === "[" ? t.slice(1, -1).split(">") : [t];
  return { first, fix } as { first: string; fix?: string };
});

/** Types like a person: slips, notices the squiggle, selects the word and fixes it. */
export function TypoText({ text = "i just [wsnna>wanna] make things [taht>that] move", speed = 75, hold = 2.2, loop = true, color = "var(--twirl-accent-2,#2440ff)", className = "" }: TypoTextProps) {
  const tokens = useMemo(() => parse(text), [text]);
  const ref = useRef<HTMLParagraphElement>(null);
  const seen = useInView(ref, { amount: 0.4 }), reduced = useReducedMotion();
  const [{ at, typed, mark }, set] = useState<{ at: number; typed: number; mark: Mark }>({ at: 0, typed: 0, mark: "" });

  useEffect(() => {
    if (reduced) { set({ at: tokens.length, typed: 0, mark: "" }); return; }
    if (!seen) return;
    let timer = 0;
    // Clearing the timer leaves the promise pending, which ends the script.
    const wait = (ms: number) => new Promise<void>((r) => { timer = window.setTimeout(r, ms); });
    (async () => {
      do {
        set({ at: 0, typed: 0, mark: "" });
        await wait(400);
        for (let i = 0; i < tokens.length; i++) {
          const { first, fix } = tokens[i];
          for (let n = 1; n <= first.length; n++) {
            set({ at: i, typed: n, mark: "" });
            await wait(speed * (0.7 + 0.6 * Math.random()));
          }
          if (fix === undefined) continue;
          await wait(220); set({ at: i, typed: first.length, mark: "bad" });
          await wait(620); set({ at: i, typed: first.length, mark: "pick" });
          await wait(480); set({ at: i, typed: fix.length, mark: "fixed" });
          await wait(380);
        }
        set({ at: tokens.length, typed: 0, mark: "" });
        await wait(hold * 1000);
      } while (loop);
    })();
    return () => clearTimeout(timer);
  }, [tokens, speed, hold, loop, seen, reduced]);

  const final = tokens.map((t) => t.fix ?? t.first).join("");
  return (
    <p ref={ref} className={`grid text-center text-4xl font-bold leading-[1.3] tracking-[-0.04em] text-[var(--twirl-fg,#1a1a1a)] md:text-6xl ${className}`}>
      {/* The finished line holds the space, so nothing below it jumps. */}
      <span className="invisible [grid-area:1/1]">{final}</span>
      <span className="sr-only">{final}</span>
      <span aria-hidden className="[grid-area:1/1]">
        {tokens.slice(0, at + 1).map(({ first, fix }, i) => {
          const here = i === at, word = here && mark !== "fixed" ? first.slice(0, typed) : fix ?? first;
          if (!word.trim()) return <span key={i}>{word && " "}</span>;
          return (
            <span key={i} className="relative inline-block whitespace-nowrap">
              <AnimatePresence>
                {here && mark === "bad" && <motion.span key="bad" className="absolute inset-x-0 -bottom-[.02em] h-[.1em] origin-left" style={{ backgroundImage: "radial-gradient(circle,var(--twirl-accent,#ff5a1f) 55%,transparent 60%)", backgroundSize: ".17em .1em" }} initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />}
                {here && mark === "pick" && (
                  <motion.span key="pick" className="absolute -inset-x-[.04em] inset-y-[.08em]" style={{ color }} initial={{ opacity: 0, scaleX: 0.7 }} animate={{ opacity: 1, scaleX: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 600, damping: 30 }}>
                    <span className="absolute inset-0 bg-current opacity-25" />
                    <span className="absolute inset-y-0 left-0 w-[.045em] bg-current" /><span className="absolute -left-[.08em] -top-[.16em] h-[.2em] w-[.2em] rounded-full bg-current" />
                    <span className="absolute inset-y-0 right-0 w-[.045em] bg-current" /><span className="absolute -bottom-[.16em] -right-[.08em] h-[.2em] w-[.2em] rounded-full bg-current" />
                  </motion.span>
                )}
              </AnimatePresence>
              {[...word].map((c, n) => (
                <motion.span key={`${n}${c}`} className="relative inline-block whitespace-pre" initial={reduced ? false : { width: 0, opacity: 0, y: ".45em", scale: 0.4 }} animate={{ width: "auto", opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 620, damping: 34 }}>{c}</motion.span>
              ))}
            </span>
          );
        })}
        {!reduced && <span key={`${at}-${typed}-${mark}`} className="-mr-[.06em] inline-block h-[1.05em] w-[.06em] animate-[twirl-caret_1s_.5s_steps(1)_infinite] rounded-full align-[-.18em]" style={{ background: color }} />}
        <style href="twirl-caret" precedence="default">{"@keyframes twirl-caret{0%,100%{opacity:0}50%{opacity:1}}"}</style>
      </span>
    </p>
  );
}
