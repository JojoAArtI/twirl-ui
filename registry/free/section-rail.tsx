"use client";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState, type RefObject } from "react";

export type SectionRailProps = {
  sections?: { title: string; body: string }[];
  /** Scroll container. Leave out to use the page. */
  container?: RefObject<HTMLElement | null>;
  /** Ticks between two sections. */
  ticks?: number;
  side?: "left" | "right";
  className?: string;
};

const TEXT = "Good motion explains. It shows where a thing came from, where it went, and what you can do with it next. Take it away and the interface still works, but every change has to be read instead of seen. The best of it is over before anyone thinks to call it an animation.";
const SECTIONS = ["Start slow", "Cut the noise", "Follow the eye", "Leave a trace"].map((title) => ({ title, body: TEXT }));

function Tick({ at, major, label, active, progress, side, onClick }: { at: number; major: boolean; label?: string; active?: boolean; progress: ReturnType<typeof useSpring>; side: "left" | "right"; onClick?: () => void }) {
  // Ticks near the reading position grow, like a ruler under a magnifier.
  const scaleX = useTransform(progress, (p) => (major ? 0.62 : 0.3) + 0.6 * Math.exp(-(((p - at) * 16) ** 2)));
  const bar = <motion.span className={`block h-[3px] w-10 rounded-full ${active ? "bg-[var(--twirl-accent,#ff5a1f)]" : "bg-[var(--twirl-fg,#1a1a1a)]"} ${major ? "" : "opacity-25"}`} style={{ scaleX, originX: side === "left" ? 0 : 1 }} />;
  if (!major) return <span aria-hidden className="block py-1">{bar}</span>;
  return (
    <button type="button" onClick={onClick} aria-current={active ? "true" : undefined} className={`group flex items-center gap-3 py-1 ${side === "right" ? "flex-row-reverse" : ""}`}>
      {bar}
      <span className={`whitespace-nowrap text-sm font-semibold text-[var(--twirl-fg,#1a1a1a)] transition duration-300 ${active ? "" : "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60"}`}>{label}</span>
    </button>
  );
}

/** Reading progress as a ruler: ticks swell where you are, long ones jump to a section. */
export function SectionRail({ sections = SECTIONS, container, ticks = 6, side = "left", className = "" }: SectionRailProps) {
  const root = useRef<HTMLDivElement>(null), parts = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: root, container, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 32 });
  useMotionValueEvent(scrollYProgress, "change", (p) => setActive(Math.min(sections.length - 1, Math.floor(p * sections.length))));
  const jump = (i: number) => {
    const el = parts.current[i]!, box = container?.current;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // scrollIntoView would move the page behind an inner scroller too
    if (box) box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top, behavior });
    else el.scrollIntoView({ behavior });
  };
  return (
    <div ref={root} className={`relative flex gap-8 px-6 ${side === "right" ? "flex-row-reverse" : ""} ${className}`}>
      <nav aria-label="Sections" className={`sticky top-10 flex h-fit w-24 shrink-0 flex-col py-6 md:w-40 ${side === "right" ? "items-end" : "items-start"}`}>
        {sections.flatMap((s, i) => [
          <Tick key={s.title} at={i / sections.length} major label={s.title} active={i === active} progress={progress} side={side} onClick={() => jump(i)} />,
          ...Array.from({ length: ticks }, (_, k) => <Tick key={`${i}-${k}`} at={(i + (k + 1) / (ticks + 1)) / sections.length} major={false} progress={progress} side={side} />),
        ])}
      </nav>
      <div className="min-w-0 flex-1">
        {sections.map((s, i) => (
          <section key={s.title} ref={(el) => { parts.current[i] = el; }} className="min-h-[440px] scroll-mt-6 py-10">
            <h3 className="text-4xl font-extrabold tracking-[-0.03em] text-[var(--twirl-fg,#1a1a1a)] md:text-6xl">{s.title}</h3>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-[var(--twirl-muted,#666)]">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
