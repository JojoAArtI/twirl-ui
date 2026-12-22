"use client";
import { useEffect, useState } from "react";

export type TypeCycleProps = {
  prefix?: string;
  /** Comma separated words to type and erase. */
  words?: string;
  /** ms per character. */
  speed?: number;
  /** ms a word stays before erasing. */
  hold?: number;
  /** Highlight the typed word. */
  highlight?: boolean;
  className?: string;
};

export function TypeCycle({ prefix = "We design for", words = "founders, artists, studios, the curious", speed = 60, hold = 1400, highlight = true, className = "" }: TypeCycleProps) {
  const list = words.split(",").map((w) => w.trim()).filter(Boolean);
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    const word = list[i % list.length] ?? "";
    const done = !del && n === word.length;
    const t = setTimeout(() => {
      if (done) return setDel(true);
      if (del && n === 0) { setDel(false); setI((k) => k + 1); return; }
      setN((k) => k + (del ? -1 : 1));
    }, done ? hold : del ? speed / 2 : speed);
    return () => clearTimeout(t);
  }, [n, del, i, words, speed, hold]);
  const word = (list[i % list.length] ?? "").slice(0, n);
  return (
    <p className={`text-4xl font-medium tracking-tight text-[var(--twirl-fg,#111)] md:text-6xl ${className}`} aria-live="polite">
      {prefix}{" "}
      <span className={highlight ? "bg-[var(--twirl-accent,#ff5a1f)] px-1 text-[var(--twirl-ink,#111)]" : "font-serif italic"}>{word}</span>
      <span aria-hidden className="ml-0.5 inline-block w-[0.08em] animate-pulse bg-current align-[-0.1em]" style={{ height: "0.9em" }} />
    </p>
  );
}
