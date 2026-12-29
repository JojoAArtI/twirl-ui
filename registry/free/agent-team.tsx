"use client";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

export type AgentTeamMember = { role: string; task: string; color?: string; text?: string };
export type AgentTeamProps = {
  prompt?: string;
  members?: AgentTeamMember[];
  doneLabel?: string;
  /** Seconds the first agent works. Each next one takes a little longer. */
  work?: number;
  loop?: boolean;
  className?: string;
};

const TEAM: AgentTeamMember[] = [
  { role: "Scout", task: "Reads forty launch pages" },
  { role: "Writer", task: "Drafts three headlines" },
  { role: "Critic", task: "Keeps the one that lands" },
];
const TONES = [["var(--twirl-accent,#ff5a1f)", "var(--twirl-ink,#1a1a1a)"], ["var(--twirl-accent-2,#2440ff)", "var(--twirl-paper,#f6f6f6)"], ["var(--twirl-accent-3,#1f7a52)", "var(--twirl-paper,#f6f6f6)"]];
const BAR = 72, ROW = 84, GAP = 12;
const top = (i: number) => BAR + GAP + 6 + i * (ROW + GAP);

/** A job drips out of the prompt as three agents. They do their part, flow back in, and the prompt turns into the answer. */
export function AgentTeam({ prompt = "Launch the new site", members = TEAM, doneLabel = "Ready to ship", work = 1.7, loop = true, className = "" }: AgentTeamProps) {
  const id = `team${useId().replace(/\W/g, "")}`;
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref, { amount: 0.4 }), reduced = !!useReducedMotion();
  const [stage, setStage] = useState<"type" | "work" | "done">("type"), [typed, setTyped] = useState(0), [ready, setReady] = useState(0);
  const count = members.length, busy = stage === "work";

  useEffect(() => {
    if (!seen) return;
    let t = 0;
    const wait = (s: number) => new Promise<void>((r) => { t = window.setTimeout(r, s * 1000); });
    (async () => {
      do {
        setStage("type"); setReady(0); setTyped(reduced ? prompt.length : 0);
        await wait(0.4);
        if (!reduced) for (let n = 1; n <= prompt.length; n++) { setTyped(n); await wait(0.045); }
        await wait(0.45); setStage("work");
        await wait(0.8 + work);
        for (let n = 1; n <= count; n++) { setReady(n); await wait(n < count ? 0.55 : 0.75); }
        setStage("done"); await wait(2.6);
      } while (loop);
    })();
    return () => clearTimeout(t);
  }, [seen, prompt, count, work, loop, reduced]);

  const drip = (i: number) => {
    const d = reduced ? 0 : 1, soft = { type: "spring", stiffness: 190, damping: 22 } as const;
    return busy
      ? { top: { ...soft, delay: i * 0.11 * d }, default: { ...soft, delay: (0.32 + i * 0.11) * d } }
      : { top: { ...soft, delay: (0.2 + (count - i) * 0.06) * d }, default: { ...soft, delay: (count - i) * 0.06 * d } };
  };
  return (
    <div ref={ref} className={`relative w-full max-w-lg ${className}`} style={{ height: top(count) }}>
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id}><feGaussianBlur stdDeviation="9" /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" /></filter></svg>
      <div aria-hidden className="absolute -inset-4 p-4" style={{ filter: `url(#${id})` }}>
        <div className="relative h-full w-full">
          {members.map((m, i) => (
            <motion.span key={i} className="absolute rounded-full" style={{ background: m.color ?? TONES[i % 3][0] }} initial={false} animate={busy ? { top: top(i), left: "0%", marginLeft: 0, width: "100%", height: ROW } : { top: 8, left: "50%", marginLeft: -28, width: "56px", height: 56 }} transition={drip(i)} />
          ))}
          <span className="absolute inset-x-0 top-0 rounded-full transition-colors duration-500" style={{ height: BAR, background: stage === "done" ? TONES[2][0] : "var(--twirl-ink,#1a1a1a)" }} />
        </div>
      </div>
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 pl-7 pr-3 text-2xl font-extrabold tracking-[-0.035em] text-[var(--twirl-paper,#f6f6f6)]" style={{ height: BAR }}>
        <motion.span key={stage === "done" ? "done" : "ask"} className="truncate" initial={reduced ? false : { opacity: stage === "type" ? 1 : 0, y: stage === "type" ? 0 : 16, filter: stage === "type" ? "blur(0px)" : "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}>
          {stage === "done" ? doneLabel : <span aria-label={prompt}>{prompt.slice(0, typed)}{stage === "type" && <i className="ml-0.5 inline-block h-[1em] w-[3px] animate-pulse rounded-full bg-[var(--twirl-accent,#ff5a1f)] align-[-.12em]" />}</span>}
        </motion.span>
        <motion.span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--twirl-paper,#f6f6f6)] text-[var(--twirl-ink,#1a1a1a)]" animate={{ scale: busy ? [1, 0.75, 1] : 1 }} transition={{ duration: 0.4 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><motion.path initial={false} animate={{ d: stage === "done" ? "M5 12.5L10 17.5L19.5 7" : busy ? "M6 13L12 19L18 13" : "M6 11L12 5L18 11" }} transition={{ type: "spring", stiffness: 300, damping: 24 }} /></svg>
        </motion.span>
      </div>
      <ul>
        {members.map((m, i) => {
          const ok = ready > i;
          return (
            <motion.li key={i} aria-hidden={!busy} className="absolute inset-x-0 flex items-center gap-4 overflow-hidden rounded-full pl-4 pr-7" style={{ top: top(i), height: ROW, color: m.text ?? TONES[i % 3][1] }} initial={false} animate={{ opacity: busy ? 1 : 0, filter: busy || reduced ? "blur(0px)" : "blur(8px)" }} transition={{ duration: busy ? 0.35 : 0.12, delay: busy && !reduced ? 0.62 + i * 0.11 : 0 }}>
              <motion.span aria-hidden className="absolute inset-0 origin-left bg-black/20" initial={false} animate={{ scaleX: busy ? 1 : 0, opacity: ok ? 0 : 1 }} transition={{ scaleX: busy ? { duration: work + i * 0.55, delay: 0.8, ease: [0.3, 0.1, 0.6, 0.95] } : { duration: 0 }, opacity: { duration: 0.4 } }} />
              <span className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-[var(--twirl-paper,#f6f6f6)] text-[var(--twirl-ink,#1a1a1a)]">
                <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  {ok ? <motion.path d="M5 12.5L10 17.5L19.5 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }} /> : <path d="M12 3a9 9 0 0 1 9 9" className="origin-center animate-spin motion-reduce:animate-none" />}
                </svg>
              </span>
              <span className="relative min-w-0"><b className="block text-2xl font-extrabold leading-none tracking-[-0.035em]">{m.role}</b><span className="mt-1 block truncate text-base font-medium opacity-85">{ok ? "Done" : m.task}</span></span>
            </motion.li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">{stage === "done" ? doneLabel : busy ? `${ready} of ${count} done` : ""}</p>
    </div>
  );
}
