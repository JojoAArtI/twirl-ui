"use client";
import { useEffect, useRef, useState } from "react";

export type StreamTextProps = {
  /** The answer so far. Append to it as tokens arrive and only the new words animate. */
  text?: string;
  /** Plays the text back word by word. Turn off when you feed it a live stream. */
  simulate?: boolean;
  /** Words per second while simulating. */
  speed?: number;
  /** How each word lands. */
  effect?: "blur" | "rise" | "ink";
  /** Blob at the end of the line while text is still coming. */
  cursor?: boolean;
  /** Set to false once a live stream has ended, so the cursor leaves. */
  streaming?: boolean;
  loop?: boolean;
  className?: string;
};

const TEXT = "Rivers bend because water is lazy. It cuts a little faster on the outside of a curve and drops its sand on the inside, so every small wiggle grows into a bigger one. Give it a few thousand years and a straight river becomes a signature.";

const css = `
.twirl-st{animation:twirl-st-blur .55s cubic-bezier(.22,1,.36,1) both;display:inline-block;white-space:pre}
.twirl-st[data-e=rise]{animation-name:twirl-st-rise}
.twirl-st[data-e=ink]{animation-name:twirl-st-ink;animation-duration:1.1s}
.twirl-st-c{display:inline-block;width:.62em;height:.62em;border-radius:50%;background:var(--twirl-accent,#ff5a1f);animation:twirl-st-c .9s ease-in-out infinite alternate}
@keyframes twirl-st-blur{from{opacity:0;filter:blur(.35em)}}
@keyframes twirl-st-rise{from{opacity:0;transform:translateY(.7em)}}
@keyframes twirl-st-ink{from{opacity:0;color:var(--twirl-accent,#ff5a1f);filter:blur(.12em)}40%{opacity:1;color:var(--twirl-accent,#ff5a1f);filter:none}}
@keyframes twirl-st-c{to{transform:scale(.55)}}
@media (prefers-reduced-motion:reduce){.twirl-st,.twirl-st-c{animation:none}}`;

/** An answer that arrives the way a model writes it, one word at a time. */
export function StreamText({ text = TEXT, simulate = true, speed = 14, effect = "ink", cursor = true, streaming = true, loop = false, className = "" }: StreamTextProps) {
  const words = text.match(/\S+\s*/g) ?? [];
  const [n, setN] = useState(0);
  const [round, setRound] = useState(0);
  const box = useRef<HTMLParagraphElement>(null);
  const shown = simulate ? Math.min(n, words.length) : words.length;
  useEffect(() => { setN(0); }, [text, effect, simulate]);
  useEffect(() => {
    if (!simulate) return;
    if (n >= words.length) {
      if (!loop) return;
      const id = setTimeout(() => { setN(0); setRound((r) => r + 1); }, 2200);
      return () => clearTimeout(id);
    }
    // Models stall at punctuation and rush through the easy words.
    const pause = /[.,!?]\s*$/.test(words[n - 1] ?? "") ? 3 : 0.6 + Math.random() * 0.8;
    const id = setTimeout(() => setN(n + 1), (1000 / speed) * pause);
    return () => clearTimeout(id);
  }, [n, simulate, speed, loop, words.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const going = simulate ? shown < words.length : streaming;
  return (
    <p ref={box} aria-label={text} aria-busy={going} className={`min-h-[9.5em] max-w-xl text-xl font-medium leading-relaxed text-[var(--twirl-fg,#1a1a1a)] md:text-2xl ${className}`}>
      <style href="twirl-stream-text" precedence="default">{css}</style>
      <span aria-hidden key={round}>
        {words.slice(0, shown).map((w, i) => <span key={i}><span className="twirl-st" data-e={effect}>{w.trimEnd()}</span>{w.slice(w.trimEnd().length)}</span>)}
        {cursor && going && <span className="twirl-st-c" />}
      </span>
    </p>
  );
}
