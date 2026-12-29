"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type BubbleChatProps = {
  /** Returns the reply. Canned replies are used without it. */
  onSend?: (text: string) => Promise<string> | string;
  /** Typed and sent by itself the first time it is seen. Leave empty to start blank. */
  opener?: string;
  replies?: string[];
  placeholder?: string;
  color?: string;
  className?: string;
};

type Message = { id: number; me: boolean; text: string | null };
const pop = { type: "spring", stiffness: 330, damping: 27, mass: 0.9 } as const;

/** What you type lifts out of the box, folds into a bubble, and the typing dots turn into the answer. */
export function BubbleChat({ onSend, opener = "can we make it feel alive?", replies = ["Already on it. Watch the edges.", "Yes. Give every move a reason and a little weight.", "Try it slower, then twice as fast."], placeholder = "Say something", color = "var(--twirl-accent-2,#2440ff)", className = "" }: BubbleChatProps) {
  const [list, setList] = useState<Message[]>([]), [draft, setDraft] = useState("");
  const root = useRef<HTMLDivElement>(null), feed = useRef<HTMLDivElement>(null), next = useRef(0), touched = useRef(false), alive = useRef(true);
  const seen = useInView(root, { once: true, amount: 0.5 }), reduced = useReducedMotion();
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: reduced ? "auto" : "smooth" }); }, [list, reduced]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    const id = next.current++, answer = next.current++;
    setList((l) => [...l, { id, me: true, text: text.trim() }]); setDraft("");
    await new Promise((r) => setTimeout(r, 650));
    if (!alive.current) return;
    setList((l) => [...l, { id: answer, me: false, text: null }]);
    let reply: string;
    try { [reply] = await Promise.all([onSend ? onSend(text) : replies[((answer - 1) / 2) % replies.length], new Promise((r) => setTimeout(r, 1250))]); } catch { reply = "That did not go through. Try again."; }
    if (alive.current) setList((l) => l.map((m) => (m.id === answer ? { ...m, text: reply } : m)));
  };
  const latest = useRef(send); latest.current = send;
  useEffect(() => {
    if (!seen || !opener) return;
    let n = 0, t = 0;
    const step = () => {
      if (touched.current) return;
      if (n < opener.length) { setDraft(opener.slice(0, ++n)); t = window.setTimeout(step, 38 + 34 * Math.random()); } else t = window.setTimeout(() => { if (!touched.current) latest.current(opener); }, 420);
    };
    t = window.setTimeout(step, 500);
    return () => clearTimeout(t);
  }, [seen, opener]);

  return (
    <div ref={root} className={`flex h-[440px] w-full max-w-lg flex-col gap-4 text-[var(--twirl-fg,#1a1a1a)] ${className}`}>
      <div ref={feed} role="log" aria-label="Messages" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overflow-x-hidden px-1 [scrollbar-width:none]">
        <span className="mt-auto" />
        <AnimatePresence initial={false}>
          {list.map((m) => (
            <motion.div
              key={m.id} layout={reduced ? false : "position"} transition={pop}
              className={`flex ${m.me ? "justify-end" : "justify-start"}`}
              initial={reduced ? false : m.me ? { y: 92, x: "-4%", scale: 1.16, filter: "blur(3px)" } : { opacity: 0, y: 24, scale: 0.5 }} animate={{ opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" }}
              style={{ transformOrigin: m.me ? "100% 100%" : "0% 100%" }}
            >
              <motion.div layout={!reduced} transition={pop} style={{ borderRadius: 26, ...(m.me ? { background: color } : {}) }} className={`max-w-[80%] overflow-hidden px-5 py-3 text-xl font-medium leading-snug tracking-[-0.02em] ${m.me ? "text-[var(--twirl-paper,#f6f6f6)]" : "bg-[color-mix(in_oklab,var(--twirl-fg,#1a1a1a)_10%,transparent)]"}`}>
                {m.text === null ? (
                  <motion.span key="dots" layout="position" role="status" aria-label="Typing" className="flex h-7 items-center gap-1.5">
                    {[0, 1, 2].map((i) => <motion.i key={i} className="h-2.5 w-2.5 rounded-full bg-current" animate={reduced ? undefined : { y: [0, -7, 0], opacity: [0.35, 1, 0.35] }} transition={{ duration: 0.9, delay: i * 0.13, repeat: Infinity, ease: "easeInOut" }} />)}
                  </motion.span>
                ) : m.me ? m.text : (
                  <motion.span layout="position" className="block">
                    {m.text.split(/(\s+)/).map((w, i) => <motion.span key={i} className="inline-block whitespace-pre" initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(5px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.3, delay: 0.08 + i * 0.022 }}>{w}</motion.span>)}
                  </motion.span>
                )}
              </motion.div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); touched.current = true; send(draft); }} className="flex items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--twirl-fg,#1a1a1a)_10%,transparent)] p-1.5 pl-6 ring-[var(--twirl-accent-2,#2440ff)] focus-within:ring-2">
        <input aria-label="Message" style={{ outline: "none" }} value={draft} placeholder={placeholder} onFocus={() => { touched.current = true; }} onChange={(e) => { touched.current = true; setDraft(e.target.value); }} className="h-12 min-w-0 flex-1 bg-transparent text-xl font-medium tracking-[-0.02em] outline-none placeholder:text-[var(--twirl-muted,#666)]" />
        <motion.button type="submit" aria-label="Send" disabled={!draft.trim()} initial={false} animate={{ scale: draft.trim() ? 1 : 0.8, rotate: draft.trim() ? 0 : 90 }} whileTap={{ scale: 0.85 }} transition={pop} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--twirl-accent,#ff5a1f)] text-[var(--twirl-ink,#1a1a1a)] disabled:opacity-50">
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V4M5 11l7-7 7 7" /></svg>
        </motion.button>
      </form>
    </div>
  );
}
