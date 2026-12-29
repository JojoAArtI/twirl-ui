"use client";
import { motion } from "motion/react";
import { useRef, useState } from "react";

export type CodeInputProps = {
  length?: number;
  /** The right answer, for the demo. In a real form use onComplete. */
  answer?: string;
  /** Resolve true to accept, false to shake and clear. */
  onComplete?: (code: string) => boolean | Promise<boolean>;
  mask?: boolean;
  label?: string;
  className?: string;
};

const spring = { type: "spring", stiffness: 520, damping: 26 } as const;

/** One-time code field. A single real input sits on top, so paste and phone autofill just work. */
export function CodeInput({ length = 6, answer = "204826", onComplete, mask = false, label = "One-time code", className = "" }: CodeInputProps) {
  const [v, setV] = useState("");
  const [focus, setFocus] = useState(false);
  const [state, setState] = useState<"typing" | "wrong" | "right">("typing");
  const input = useRef<HTMLInputElement>(null);
  const change = async (raw: string) => {
    if (state !== "typing") return;
    const next = raw.replace(/\D/g, "").slice(0, length);
    setV(next);
    if (next.length < length) return;
    const ok = onComplete ? await onComplete(next) : next === answer.slice(0, length);
    setState(ok ? "right" : "wrong");
    if (!ok) setTimeout(() => { setV(""); setState("typing"); input.current?.focus(); }, 700);
  };
  return (
    <div className={`text-center ${className}`}>
      <motion.div className="relative inline-flex gap-2" animate={{ x: state === "wrong" ? [0, -14, 12, -9, 6, 0] : 0 }} transition={{ duration: 0.5 }}>
        {Array.from({ length }, (_, i) => {
          const here = focus && state === "typing" && i === Math.min(v.length, length - 1);
          return (
            <motion.span
              key={i} aria-hidden
              className="relative grid h-14 w-10 place-items-center overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] text-2xl font-extrabold tabular-nums text-[var(--twirl-fg,#1a1a1a)] md:h-20 md:w-16 md:text-4xl"
              style={{ borderRadius: 16, boxShadow: here ? "0 0 0 2px var(--twirl-accent,#ff5a1f)" : "0 0 0 1px var(--twirl-border,rgba(26,26,26,.13))" }}
              animate={state === "right" ? { y: [0, -12, 0], backgroundColor: "var(--twirl-accent-3,#1f7a52)", color: "#ffffff" } : {}}
              transition={{ delay: i * 0.05, duration: 0.4 }}
            >
              {v[i] && <motion.span key={v[i] + i} initial={{ y: 34, scale: 0.5, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={spring}>{mask ? "•" : v[i]}</motion.span>}
              {here && !v[i] && <motion.span className="h-1/2 w-0.5 bg-[var(--twirl-accent,#ff5a1f)]" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 1] }} />}
            </motion.span>
          );
        })}
        <input
          ref={input} value={v} onChange={(e) => change(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          // keep the caret at the end, the boxes always fill left to right
          onSelect={(e) => { const n = e.currentTarget.value.length; if (e.currentTarget.selectionEnd !== n) e.currentTarget.setSelectionRange(n, n); }}
          inputMode="numeric" autoComplete="one-time-code" aria-label={label} aria-invalid={state === "wrong"}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent focus-visible:outline-none!"
        />
      </motion.div>
      <p aria-live="polite" className="mt-5 text-sm font-medium text-[var(--twirl-muted,#666)]">{state === "right" ? "That is the one" : state === "wrong" ? "Not that one, try again" : onComplete ? label : `Type ${answer.slice(0, length)}`}</p>
    </div>
  );
}
