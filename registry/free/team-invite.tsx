"use client";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type TeamInvitePerson = { name: string; src: string };
export type TeamInviteProps = {
  people?: TeamInvitePerson[];
  /** How many are in the team at the start. The rest get carried in. */
  start?: number;
  /** Name on the cursor. */
  host?: string;
  color?: string;
  loop?: boolean;
  className?: string;
};

const PEOPLE: TeamInvitePerson[] = [{ name: "Ada", src: "/demo/01.webp" }, { name: "Noor", src: "/demo/21.webp" }, { name: "Sol", src: "/demo/13.webp" }, { name: "Wren", src: "/demo/05.webp" }, { name: "Kit", src: "/demo/08.webp" }];
const spring = { type: "spring", stiffness: 380, damping: 24 } as const;

/** Someone picks up a face, swings it over and drops it into the empty seat. The row makes room. */
export function TeamInvite({ people = PEOPLE, start = 2, host = "Mia", color = "var(--twirl-accent-2,#2440ff)", loop = true, className = "" }: TeamInviteProps) {
  const root = useRef<HTMLDivElement>(null), seat = useRef<HTMLSpanElement>(null), seen = useInView(root, { amount: 0.5 }), reduced = useReducedMotion();
  const [team, setTeam] = useState(start), [held, setHeld] = useState(false), [note, setNote] = useState("");
  const x = useMotionValue(0), y = useMotionValue(220), show = useMotionValue(0);
  // The face hangs from the pointer and swings behind it.
  const swing = useSpring(useTransform(useVelocity(x), [-1400, 1400], [32, -32], { clamp: true }), { stiffness: 170, damping: 9 });

  useEffect(() => {
    if (!seen) return;
    if (reduced) { setTeam(people.length); return; }
    let live = true;
    const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
    const spot = () => { const a = root.current!.getBoundingClientRect(), b = seat.current!.getBoundingClientRect(); return [b.left + b.width / 2 - a.left - a.width / 2, b.top + b.height / 2 - a.top - a.height / 2]; };
    const path = (tx: number, ty: number, duration: number) => { animate(x, tx, { duration, ease: [0.6, 0, 0.15, 1] }); return animate(y, ty, { duration, ease: [0.35, 0, 0.35, 1] }); };
    (async () => {
      do {
        setTeam(start); setNote(""); setHeld(false); show.set(0);
        await wait(0.6); if (!live) return;
        for (let i = start; i < people.length; i++) {
          const w = root.current!.clientWidth / 2;
          x.set(i % 2 ? w * 0.8 : -w * 0.8); y.set(190); setHeld(true); animate(show, 1, { duration: 0.2 });
          await wait(0.1); if (!live) return;
          const [tx, ty] = spot();
          await path(tx, ty, 1.05); if (!live) return;
          await wait(0.12); if (!live) return;
          setHeld(false); setTeam(i + 1); setNote(`${people[i].name} is in`);
          await wait(0.3); if (!live) return;
          animate(show, 0, { duration: 0.35, delay: 0.35 });
          await path(tx + (i % 2 ? -170 : 170), 170, 0.75); if (!live) return;
          await wait(0.45); if (!live) return;
        }
        await wait(2.4);
      } while (live && loop);
    })();
    return () => { live = false; x.stop(); y.stop(); show.stop(); };
  }, [seen, people, start, loop, reduced, x, y, show]);

  const full = team >= people.length, next = people[team];
  const face = "h-20 w-20 rounded-full object-cover object-top sm:h-28 sm:w-28";
  return (
    <div ref={root} className={`relative grid h-[340px] w-full max-w-xl place-items-center text-[var(--twirl-fg,#1a1a1a)] ${className}`}>
      <div className="grid justify-items-center gap-6">
        <motion.ul className="flex items-center" transition={spring}>
          {people.slice(0, team).map((m, i) => (
            <motion.li key={m.name} layout={!reduced} transition={spring} className="relative -ml-5 first:ml-0 sm:-ml-7" style={{ zIndex: i }} whileHover={{ y: -14, rotate: i % 2 ? 6 : -6 }}>
              <motion.img src={m.src} alt={m.name} title={m.name} draggable={false} className={`${face} ring-[6px] ring-[var(--twirl-surface,#ebebeb)]`} initial={reduced || i < start ? false : { scale: 1.12 }} animate={{ scale: [1.12, 0.86, 1.06, 1] }} transition={{ duration: 0.5 }} />
              {i >= start && !reduced && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border-4" style={{ borderColor: color }} initial={{ scale: 1, opacity: 1 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.7, ease: "easeOut" }} />}
            </motion.li>
          ))}
          <AnimatePresence initial={false}>
            {!full && (
              <motion.li key="seat" layout={!reduced} transition={spring} exit={{ scale: 0, opacity: 0 }} className="ml-3 sm:ml-4">
                <motion.span ref={seat} className="grid h-20 w-20 place-items-center sm:h-28 sm:w-28" animate={{ scale: held ? 1.08 : 1 }} transition={spring}>
                  <svg aria-hidden viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none" stroke="currentColor" strokeLinecap="round"><circle cx="50" cy="50" r="46" strokeWidth="4" strokeDasharray="10 14.1" className="origin-center animate-[spin_14s_linear_infinite] motion-reduce:animate-none" /><path d="M50 36v28M36 50h28" strokeWidth="6" /></svg>
                </motion.span>
              </motion.li>
            )}
          </AnimatePresence>
        </motion.ul>
        <p aria-live="polite" className="h-10 text-3xl font-extrabold tracking-[-0.04em]"><motion.span key={note || "ask"} className="inline-block" initial={reduced ? false : { opacity: 0, y: 16, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}>{reduced || full ? `All ${people.length} of you` : note || "One more seat"}</motion.span></p>
      </div>
      {!reduced && (
        <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20" style={{ x, y, opacity: show }}>
          <motion.div className="absolute -left-10 -top-10 origin-[50%_10%] sm:-left-14 sm:-top-14" style={{ rotate: swing }}>
            {held && next && <motion.img src={next.src} alt="" className={`${face} max-w-none shadow-[0_22px_30px_-12px_rgba(0,0,0,.5)]`} initial={{ scale: 0.7 }} animate={{ scale: 1.12 }} transition={spring} />}
          </motion.div>
          <motion.svg width="40" height="40" viewBox="0 0 24 24" className="absolute left-0 top-0" animate={{ scale: held ? 0.88 : 1 }}><path d="M3 2.5L21 10L13 13L10 21Z" fill={color} stroke="var(--twirl-paper,#f6f6f6)" strokeWidth="1.8" strokeLinejoin="round" /></motion.svg>
          <span className="absolute left-8 top-9 rounded-full px-4 py-1 text-lg font-bold text-[var(--twirl-paper,#f6f6f6)]" style={{ background: color }}>{host}</span>
        </motion.div>
      )}
    </div>
  );
}
