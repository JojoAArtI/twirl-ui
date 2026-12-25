"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/*
 * Text Reveal – a text effect, in a single self-contained file.
 * When the text scrolls into view it arrives piece by piece – word by word or letter by letter –
 * each piece fading in out of a soft blur while it rises a little, one after another.
 * Screen readers get the whole sentence at once; the moving pieces are hidden from them.
 * Font, size and color come from the parent.
 */

export type BlurTextRevealProps = {
  /** The text to reveal */
  text?: string;
  /** Reveal word by word or letter by letter */
  by?: "word" | "char";
  /** Time between two pieces, in ms */
  stagger?: number;
  /** Wait before the first piece, in ms */
  delay?: number;
  /** Time each piece takes to arrive, in ms */
  duration?: number;
  /** Element to render */
  as?: "p" | "h1" | "h2" | "h3" | "span";
  /** Reveal only the first time; otherwise it plays again each time it enters the view */
  once?: boolean;
  className?: string;
};

/** Letters as people see them – a family emoji or a Thai syllable with its marks stays one piece */
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s));

export function BlurTextReveal({ text = "Every word arrives out of a soft blur, one after another.", by = "word", stagger = 40, delay = 0, duration = 700, as: Tag = "p", once = true, className }: BlurTextRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setShown(true);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            if (once) io.disconnect();
          } else if (!once) {
            setShown(false);
          }
        }
      },
      // From the first visible pixel – a long paragraph taller than the screen would never reach 30%
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  // Words and the whitespace between them; whitespace stays plain text so lines wrap normally
  let i = 0;
  const parts = text.split(/(\s+)/).map((part, k) => {
    if (part === "") return null;
    if (/^\s+$/.test(part)) return part;
    if (by === "word") {
      return (
        <span key={k} className="twirl-trv__p" style={{ "--twirl-trv-i": i++ } as CSSProperties}>
          {part}
        </span>
      );
    }
    // Letter by letter: the letters of a word sit in one unbreakable group
    return (
      <span key={k} className="twirl-trv__w">
        {graphemes(part).map((ch, c) => (
          <span key={c} className="twirl-trv__p" style={{ "--twirl-trv-i": i++ } as CSSProperties}>
            {ch}
          </span>
        ))}
      </span>
    );
  });

  return (
    <Tag
      ref={ref as never}
      className={["twirl-trv", className].filter(Boolean).join(" ")}
      data-shown={shown ? "" : undefined}
      style={
        {
          "--twirl-trv-stagger": `${stagger}ms`,
          "--twirl-trv-delay": `${delay}ms`,
          "--twirl-trv-duration": `${duration}ms`,
        } as CSSProperties
      }
    >
      {/* React 19 hoists this into <head> once, no matter how many instances render */}
      <style href="twirl-text-reveal" precedence="default">
        {css}
      </style>
      <span className="twirl-trv__sr">{text}</span>
      <span aria-hidden="true">{parts}</span>
    </Tag>
  );
}

const css = /* css */ `
.twirl-trv {
  --twirl-trv-blur: 8px;
  --twirl-trv-rise: 0.35em;
  --twirl-trv-ease: cubic-bezier(0.2, 0.7, 0.2, 1);
}
.twirl-trv__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.twirl-trv__w {
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
}
/* A word longer than the line breaks inside instead of running past it */
.twirl-trv__p, .twirl-trv__w { overflow-wrap: anywhere; }
.twirl-trv__w:has(> .twirl-trv__p) { white-space: normal; }
.twirl-trv__p {
  display: inline-block;
  opacity: 0;
  filter: blur(var(--twirl-trv-blur));
  transform: translateY(var(--twirl-trv-rise));
  will-change: opacity, filter, transform;
}
.twirl-trv[data-shown] .twirl-trv__p {
  animation: twirl-trv-in var(--twirl-trv-duration) var(--twirl-trv-ease) both;
  animation-delay: calc(var(--twirl-trv-delay) + var(--twirl-trv-i) * var(--twirl-trv-stagger));
}
@keyframes twirl-trv-in {
  from {
    opacity: 0;
    filter: blur(var(--twirl-trv-blur));
    transform: translateY(var(--twirl-trv-rise));
  }
  to {
    opacity: 1;
    filter: blur(0);
    transform: none;
  }
}

/* Reduced motion: the text is simply there */
@media (prefers-reduced-motion: reduce) {
  .twirl-trv .twirl-trv__p,
  .twirl-trv[data-shown] .twirl-trv__p {
    opacity: 1;
    filter: none;
    transform: none;
    animation: none;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html>.
   The text takes its color from the parent, so only the blur softens a touch on dark backgrounds */
:where(.dark, [data-theme="dark"]) .twirl-trv {
  --twirl-trv-blur: 6px;
}
`;
