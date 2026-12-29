"use client";
import { motion } from "motion/react";
import { useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type ThemeToggleProps = {
  /** How the new theme takes over the page. */
  reveal?: "circle" | "drip" | "none";
  /** Seconds. */
  duration?: number;
  size?: number;
  /** localStorage key that remembers the choice ("1" is dark). Empty turns it off. */
  storageKey?: string;
  className?: string;
};

// The class on <html> is the single source of truth, so several toggles always agree.
const watch = (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributeFilter: ["class"] }); return () => o.disconnect(); };
const isDark = () => document.documentElement.classList.contains("dark");

function dripPath(t: number) {
  // Columns of ink run down at their own pace, each with a rounded tip. Sampled into a polygon for clip-path.
  const pts = Array.from({ length: 193 }, (_, i) => {
    const x = i / 192, col = Math.min(15, Math.floor(x * 16)), u = (x * 16 - col) * 2 - 1;
    const lag = Math.abs(Math.sin(col * 12.9898 + 4.1)), tip = 1 - Math.sqrt(Math.max(0, 1 - u * u));
    return `${(x * 100).toFixed(2)}% ${(Math.max(0, Math.min(1, t * 1.8 - lag * 0.55 - tip * 0.16)) * 104).toFixed(2)}%`;
  });
  return `polygon(0% 0%, ${pts.join(", ")}, 100% 0%)`;
}

/** Light and dark, with the new theme wiping over the page from the button. */
export function ThemeToggle({ reveal = "drip", duration = 1, size = 44, storageKey = "theme-dark", className = "" }: ThemeToggleProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const dark = useSyncExternalStore(watch, isDark, () => false);
  const flip = () => {
    const set = () => {
      document.documentElement.classList.toggle("dark", !dark);
      if (storageKey) try { localStorage.setItem(storageKey, dark ? "0" : "1"); } catch { /* private mode */ }
    };
    if (reveal === "none" || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return set();
    const r = ref.current!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const off = document.createElement("style"); // no cross-fade, and no color transitions inside the snapshot
    off.textContent = "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}*{transition:none!important}";
    document.head.append(off);
    const vt = document.startViewTransition(() => flushSync(set));
    vt.ready.then(() => document.documentElement.animate(
      { clipPath: reveal === "drip" ? Array.from({ length: 21 }, (_, i) => dripPath(i / 20)) : [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: duration * 1000, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)", fill: "both" },
    )).catch(() => {});
    vt.finished.finally(() => off.remove());
  };
  return (
    <button ref={ref} type="button" onClick={flip} aria-label="Dark mode" aria-pressed={dark} className={`grid shrink-0 place-items-center rounded-full bg-[var(--twirl-surface,#ebebeb)] text-[var(--twirl-fg,#1a1a1a)] transition-colors hover:bg-[var(--twirl-fg,#1a1a1a)] hover:text-[var(--twirl-bg,#f6f6f6)] ${className}`} style={{ width: size, height: size }}>
      <motion.svg aria-hidden width={size * 0.46} height={size * 0.46} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" initial={false} animate={{ rotate: dark ? -40 : 0 }} transition={{ type: "spring", stiffness: 200, damping: 16 }}>
        <mask id="twirl-moon"><rect width="24" height="24" fill="#fff" /><motion.circle r="8" fill="#000" stroke="none" initial={false} animate={{ cx: dark ? 17 : 30, cy: dark ? 8 : -2 }} transition={{ type: "spring", stiffness: 200, damping: 20 }} /></mask>
        <motion.circle cx="12" cy="12" fill="currentColor" stroke="none" mask="url(#twirl-moon)" initial={false} animate={{ r: dark ? 9.5 : 5.2 }} transition={{ type: "spring", stiffness: 200, damping: 20 }} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <motion.line key={i} x1={12 + Math.cos(a) * 8.6} y1={12 + Math.sin(a) * 8.6} x2={12 + Math.cos(a) * 10.8} y2={12 + Math.sin(a) * 10.8} initial={false} animate={{ opacity: dark ? 0 : 1, pathLength: dark ? 0 : 1 }} transition={{ delay: dark ? 0 : 0.1 + i * 0.025, duration: 0.2 }} />;
        })}
      </motion.svg>
    </button>
  );
}
