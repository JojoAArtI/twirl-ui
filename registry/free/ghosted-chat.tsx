"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type GhostedChatProps = {
  /** Your messages, split with |. */
  messages?: string;
  /** What finally comes back. Leave empty for silence. */
  reply?: string;
  receipt?: string;
  color?: string;
  loop?: boolean;
  className?: string;
};

type Life = "wait" | "sent" | "ghost" | "gone";
const spring = { type: "spring", stiffness: 360, damping: 25 } as const;

function Ghost({ i }: { i: number }) {
  return (
    <svg aria-hidden viewBox="0 0 60 70" className="h-full w-full overflow-visible">
      <motion.path fill="var(--twirl-paper,#f6f6f6)" stroke="var(--twirl-ink,#1a1a1a)" strokeWidth="3" strokeLinejoin="round" animate={{ d: ["M4 30C4 14 15 3 30 3C45 3 56 14 56 30L56 64C52 68 47 66 43 62C39 58 34 58 30 62C26 66 21 66 17 62C13 58 8 60 4 64Z", "M4 30C4 14 15 3 30 3C45 3 56 14 56 30L56 62C52 58 47 58 43 62C39 66 34 66 30 62C26 58 21 58 17 62C13 66 8 68 4 62Z"] }} transition={{ duration: 0.5, repeat: Infinity, repeatType: "mirror", ease: "easeInOut", delay: i * 0.1 }} />
      <motion.g fill="var(--twirl-ink,#1a1a1a)" style={{ transformOrigin: "30px 28px" }} animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 1.6, times: [0, 0.6, 0.68, 0.76], repeat: Infinity, delay: i * 0.3 }}><ellipse cx="21" cy="28" rx="4" ry="6" /><ellipse cx="39" cy="28" rx="4" ry="6" /></motion.g>
      <ellipse cx="30" cy="41" rx="3.5" ry="4.5" fill="var(--twirl-ink,#1a1a1a)" />
    </svg>
  );
}

/** Messages left on read. They wait, they turn into ghosts, and they float away. Then the reply comes. */
export function GhostedChat({ messages = "Hey, are we still on for today?|I am outside|Hello?", reply = "omg just saw this", receipt = "Read yesterday", color = "var(--twirl-accent-2,#2440ff)", loop = true, className = "" }: GhostedChatProps) {
  const list = useMemo(() => messages.split("|").map((m) => m.trim()).filter(Boolean), [messages]);
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref, { amount: 0.4 }), reduced = useReducedMotion();
  const [life, setLife] = useState<Life[]>([]), [read, setRead] = useState(false), [back, setBack] = useState<"" | "typing" | "said">("");

  useEffect(() => {
    if (!seen) return;
    if (reduced) { setLife(list.map(() => "sent")); setRead(true); setBack("said"); return; }
    let t = 0;
    const wait = (s: number) => new Promise<void>((r) => { t = window.setTimeout(r, s * 1000); });
    const mark = (i: number, to: Life) => setLife((l) => list.map((_, k) => (k === i ? to : l[k] ?? "wait")));
    (async () => {
      do {
        setLife(list.map(() => "wait")); setRead(false); setBack("");
        await wait(0.4);
        for (let i = 0; i < list.length; i++) { mark(i, "sent"); await wait(0.75); }
        setRead(true); await wait(1.5);
        for (let i = 0; i < list.length; i++) { mark(i, "ghost"); await wait(0.28); }
        await wait(1.1); setRead(false);
        for (let i = 0; i < list.length; i++) { mark(i, "gone"); await wait(0.24); }
        await wait(1.1);
        if (reply) { setBack("typing"); await wait(1.3); setBack("said"); await wait(2.4); }
      } while (loop);
    })();
    return () => clearTimeout(t);
  }, [seen, list, reply, loop, reduced]);

  return (
    <div ref={ref} className={`relative flex h-[380px] w-full max-w-md flex-col justify-center gap-3 text-2xl font-bold tracking-[-0.03em] ${className}`}>
      <p className="sr-only">{list.join(". ")}. {receipt}. {reply}</p>
      {list.map((m, i) => {
        const s = life[i] ?? "wait", spook = s === "ghost" || s === "gone";
        return (
          <motion.div key={i} aria-hidden className="relative flex justify-end" initial={false} animate={s === "gone" ? { y: -300, x: [0, -26, 18, -14], rotate: [0, -9, 8, -6], opacity: [1, 1, 0.8, 0] } : { y: s === "wait" ? 50 : 0, x: 0, rotate: 0, opacity: s === "wait" ? 0 : 1, scale: s === "wait" ? 0.6 : 1 }} transition={s === "gone" ? { duration: 1.7, ease: "easeIn", x: { duration: 1.7, ease: "easeInOut" }, rotate: { duration: 1.7, ease: "easeInOut" } } : s === "wait" ? { duration: 0 } : spring} style={{ transformOrigin: "100% 100%" }}>
            <motion.span className="block whitespace-nowrap px-6 py-4 text-[var(--twirl-paper,#f6f6f6)] max-sm:text-xl" style={{ background: color, borderRadius: 30, transformOrigin: "calc(100% - 34px) 50%" }} initial={false} animate={spook ? { scaleX: 0.16, scaleY: 0.9, opacity: 0, filter: "blur(8px)" } : { scaleX: 1, scaleY: 1, opacity: 1, filter: "blur(0px)" }} transition={{ duration: spook ? 0.3 : 0 }}>{m}</motion.span>
            <motion.span className="absolute right-1 top-1/2 -mt-[37px] h-[74px] w-[64px]" initial={false} animate={spook ? { scale: 1, opacity: 1, y: [0, -8, 0] } : { scale: 0.2, opacity: 0 }} transition={spook ? { ...spring, damping: 13, delay: 0.16, y: { duration: 1.3, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 } } : { duration: 0 }}><Ghost i={i} /></motion.span>
          </motion.div>
        );
      })}
      <motion.p aria-hidden className="h-6 pr-2 text-right text-base font-medium text-[var(--twirl-muted,#666)]" initial={false} animate={{ opacity: read ? 1 : 0, y: read ? 0 : -8 }}>{receipt}</motion.p>
      <AnimatePresence>
        {back && (
          <motion.div key="back" aria-hidden className={`${reduced ? "" : "absolute inset-x-0 top-1/2 -mt-9"} flex`} initial={{ opacity: 0, scale: 0.5, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }} transition={spring} style={{ transformOrigin: "0% 100%" }}>
            <motion.span layout={!reduced} transition={spring} className="flex min-h-[72px] items-center bg-[var(--twirl-accent,#ff5a1f)] px-7 text-[var(--twirl-ink,#1a1a1a)]" style={{ borderRadius: 36 }}>
              {back === "typing" ? <motion.span layout="position" key="dots" className="flex gap-2">{[0, 1, 2].map((i) => <motion.i key={i} className="h-3 w-3 rounded-full bg-current" animate={{ y: [0, -9, 0] }} transition={{ duration: 0.8, delay: i * 0.12, repeat: Infinity }} />)}</motion.span> : <motion.span layout="position" key="text" className="whitespace-nowrap text-3xl max-sm:text-2xl" initial={reduced ? false : { opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}>{reply}</motion.span>}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
