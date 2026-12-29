"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

export type HelloLoaderProps = {
  words?: string[];
  /** ms per word. */
  interval?: number;
  /** Curved bottom edge on exit. */
  curve?: boolean;
  loop?: boolean;
  children?: ReactNode;
  className?: string;
};

export function HelloLoader({
  words = ["Hello", "Bonjour", "Ciao", "Olà", "やあ", "Hallo", "Hej", "नमस्ते"],
  interval = 110,
  curve = true,
  loop = false,
  children,
  className = "",
}: HelloLoaderProps) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    setI(0); setDone(false);
    let n = 0;
    const t = setInterval(() => {
      n++;
      if (n >= words.length) { clearInterval(t); setDone(true); return; }
      setI(n);
    }, interval);
    return () => clearInterval(t);
  }, [run, interval, words.length]);

  useEffect(() => {
    if (done && loop) { const t = setTimeout(() => setRun((r) => r + 1), 1800); return () => clearTimeout(t); }
  }, [done, loop]);

  return (
    <section className={`relative isolate h-[560px] w-full overflow-hidden bg-[var(--twirl-bg,#f6f6f6)] ${className}`}>
      <div className="grid h-full place-items-center">
        {children ?? <h2 className="text-6xl font-extrabold tracking-[-0.055em] text-[var(--twirl-fg,#111)] md:text-8xl">Welcome in.</h2>}
      </div>
      <AnimatePresence>
        {!done && (
          <motion.div
            key={run}
            className="absolute inset-0 z-10 grid place-items-center bg-[var(--twirl-ink,#111)]"
            initial={{ y: 0 }}
            exit={{ y: "-100%", transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1], delay: 0.05 } }}
          >
            <motion.p initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.12 }} className="flex items-center gap-4 text-6xl font-extrabold tracking-[-0.05em] text-[var(--twirl-paper,#f6f6f6)] md:text-8xl">
              <span className="h-5 w-5 rounded-full bg-[var(--twirl-accent,#ff5a1f)]" />
              {words[i]}
            </motion.p>
            {curve && (
              <svg className="absolute left-0 top-full h-[120px] w-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
                <path d="M0 0 Q50 10 100 0 Z" fill="var(--twirl-ink,#111)" />
              </svg>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
