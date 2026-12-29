"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type PromptBoxProps = {
  /** Ideas that rotate through the empty field. Tab accepts the one on screen. */
  suggestions?: string[];
  /** Tools the visitor can switch on. */
  tools?: string[];
  onSend?: (text: string, tools: string[]) => void | Promise<unknown>;
  /** Seconds between suggestions. */
  interval?: number;
  className?: string;
};

const IDEAS = ["Design a poster for a jazz night", "Explain this error like I am tired", "Turn my notes into a launch plan", "Find a cheaper flight on Friday"];
const spring = { type: "spring", stiffness: 420, damping: 30 } as const;

/** Chat input for an AI product: it grows, suggests, switches tools and can stop a running answer. */
export function PromptBox({ suggestions = IDEAS, tools = ["Search", "Code", "Images"], onSend, interval = 2.6, className = "" }: PromptBoxProps) {
  const [text, setText] = useState("");
  const [i, setI] = useState(0);
  const [on, setOn] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null), run = useRef(0);
  useEffect(() => {
    if (text || busy || suggestions.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % suggestions.length), interval * 1000);
    return () => clearInterval(id);
  }, [text, busy, interval, suggestions.length]);
  useEffect(() => { const a = area.current!; a.style.height = "0"; a.style.height = `${Math.min(a.scrollHeight, 200)}px`; }, [text]);
  useEffect(() => () => { run.current = -1; }, []);
  const send = async () => {
    if (busy) { run.current++; return setBusy(false); }
    if (!text.trim()) return;
    const mine = ++run.current;
    setBusy(true); setText("");
    try { await (onSend ? onSend(text, on) : new Promise((r) => setTimeout(r, 2600))); } finally { if (run.current === mine) setBusy(false); }
  };
  const ready = !!text.trim() || busy;
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} onClick={() => area.current?.focus()} className={`w-full max-w-xl cursor-text rounded-[28px] bg-[var(--twirl-bg,#f6f6f6)] p-4 text-[var(--twirl-fg,#1a1a1a)] shadow-[0_0_0_1px_var(--twirl-border,rgba(26,26,26,.13)),0_20px_50px_-20px_rgba(0,0,0,.25)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--twirl-accent,#ff5a1f),0_20px_50px_-20px_rgba(0,0,0,.25)] ${className}`}>
      <div className="relative min-h-14 px-2 pt-1 text-lg">
        <textarea
          ref={area} rows={1} value={text} aria-label="Message" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) send(); }
            if (e.key === "Tab" && !text && !e.shiftKey && !busy) { e.preventDefault(); setText(suggestions[i]); }
          }}
          className="relative block w-full resize-none bg-transparent leading-7 outline-none focus-visible:outline-none!"
        />
        {!text && (
          <div aria-hidden className="pointer-events-none absolute inset-x-2 top-1 h-7 overflow-hidden leading-7 text-[var(--twirl-muted,#666)]">
            <AnimatePresence initial={false}>
              <motion.p key={busy ? "busy" : i} className="absolute inset-x-0 truncate" initial={{ y: 26, opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: -26, opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                {busy ? "Working on it" : suggestions[i]}{!busy && <kbd className="ml-2 rounded-md bg-[var(--twirl-fg,#1a1a1a)]/8 px-1.5 py-0.5 text-xs font-semibold">Tab</kbd>}
              </motion.p>
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        {tools.map((t) => {
          const active = on.includes(t);
          return (
            <motion.button key={t} layout type="button" aria-pressed={active} onClick={() => setOn((o) => (active ? o.filter((x) => x !== t) : [...o, t]))} transition={spring} whileTap={{ scale: 0.92 }} style={{ borderRadius: 99 }} className={`flex h-10 items-center gap-2 px-4 text-sm font-semibold transition-colors ${active ? "bg-[var(--twirl-fg,#1a1a1a)] text-[var(--twirl-bg,#f6f6f6)]" : "bg-[var(--twirl-surface,#ebebeb)] hover:bg-[var(--twirl-fg,#1a1a1a)]/15"}`}>
              <AnimatePresence initial={false}>{active && <motion.span key="dot" aria-hidden initial={{ width: 0, opacity: 0 }} animate={{ width: 8, opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="h-2 rounded-full bg-[var(--twirl-accent,#ff5a1f)]" />}</AnimatePresence>
              <motion.span layout="position">{t}</motion.span>
            </motion.button>
          );
        })}
        <motion.button type="submit" disabled={!ready} aria-label={busy ? "Stop" : "Send"} animate={{ scale: ready ? 1 : 0.86 }} whileTap={{ scale: 0.8 }} transition={spring} className={`ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${ready ? "bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)]" : "bg-[var(--twirl-surface,#ebebeb)] text-[var(--twirl-muted,#666)]"}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.svg key={busy ? "stop" : "send"} aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 60 }} transition={{ duration: 0.14 }}>
              {busy ? <rect x="4" y="4" width="10" height="10" rx="2" fill="currentColor" stroke="none" /> : <path d="M9 15V3M4 8l5-5 5 5" />}
            </motion.svg>
          </AnimatePresence>
        </motion.button>
      </div>
    </form>
  );
}
