"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
 * Thinking Loader – a small "the model is working" chip, in a single self-contained file.
 * A thin eight-ray spinner in the accent color and a quiet label with a band sweeping over it. The label walks
 * through phases (Thinking → Searching the web → …): the old one rolls up and blurs out, the new one rolls in,
 * and the chip glides to its new width. When done, the spinner turns into a check: "Thought for 6s".
 * The styles are injected below, so no extra files are needed.
 */

export type ThinkingLoaderProps = {
  /** Labels to walk through, one after another */
  phases?: string[];
  /** Time per phase, in ms */
  interval?: number;
  /** Show a specific phase instead of advancing on a timer – e.g. from your stream events */
  phase?: number;
  /** Start over after the last phase instead of holding it */
  loop?: boolean;
  /** Finished: the spinner turns into a check and the label into doneLabel */
  done?: boolean;
  /** Label once done – a string, or a function that gets the seconds since the loader started */
  doneLabel?: string | ((seconds: number) => string);
  size?: "sm" | "md";
  /** "pill" = bordered capsule, "plain" = just the spinner and the label */
  variant?: "pill" | "plain";
  className?: string;
};

const DEFAULT_PHASES = ["Thinking", "Searching the web", "Reading sources", "Writing response"];
const RAYS = Array.from({ length: 8 }, (_, i) => i);
const took = (s: number) => {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
};

export function ThinkingLoader({
  phases: phasesProp = DEFAULT_PHASES,
  interval: intervalProp = 2200,
  phase,
  loop = false,
  done = false,
  doneLabel = (s) => `Thought for ${took(s)}`,
  size = "md",
  variant = "pill",
  className,
}: ThinkingLoaderProps) {
  const given = Array.isArray(phasesProp) ? phasesProp.map((p) => String(p ?? "")) : [];
  const phases = given.length ? given : DEFAULT_PHASES.slice(0, 1);
  const interval = Number.isFinite(intervalProp) && intervalProp > 0 ? Math.max(intervalProp, 200) : 2200;
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(() => Date.now());
  const [seconds, setSeconds] = useState<number | null>(null);

  // Read the clock in the same render that turns done on – and restart it when work starts again
  const elapsed = seconds ?? Math.max(1, Math.round((Date.now() - started) / 1000));
  if (done && seconds === null) setSeconds(elapsed);
  if (!done && seconds !== null) {
    setSeconds(null);
    setStarted(Date.now());
    setStep(0);
  }

  useEffect(() => {
    if (done || (phase !== undefined && Number.isFinite(phase)) || phases.length < 2) return;
    const id = window.setInterval(() => setStep((s) => (s + 1 < phases.length ? s + 1 : loop ? 0 : s)), interval);
    return () => window.clearInterval(id);
  }, [done, phase, phases.length, interval, loop]);

  const wanted = phase !== undefined && Number.isFinite(phase) ? Math.floor(phase) : step;
  const index = Math.min(Math.max(wanted, 0), Math.max(phases.length - 1, 0));
  const label = String((done ? (typeof doneLabel === "function" ? doneLabel(elapsed) : doneLabel) : phases[index]) ?? "");

  // The label on screen and the one rolling out – swapped during render so both animate in the same frame
  const [shown, setShown] = useState({ key: 0, text: label });
  const [leaving, setLeaving] = useState<{ key: number; text: string } | null>(null);
  if (label !== shown.text) {
    setLeaving(shown);
    setShown({ key: shown.key + 1, text: label });
  }

  // The text box takes the width of the incoming label, so the pill glides to its new size
  const root = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const current = useRef<HTMLSpanElement>(null);
  const measured = useRef(false);
  const doneAtMount = useRef(done);
  const still = doneAtMount.current && done && shown.key === 0;
  const fit = useRef(() => {});
  fit.current = () => {
    const r = root.current;
    const b = box.current;
    const c = current.current;
    if (!r || !b || !c) return;
    const full = c.scrollWidth + 1;
    const parent = r.parentElement;
    const was = { width: b.style.width, transition: b.style.transition };
    b.style.transition = "none";
    b.style.width = `${full}px`;
    const pad = parent ? getComputedStyle(parent) : null;
    const inner = parent && pad ? parent.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight) : 0;
    const room = parent ? Math.floor(inner - (r.offsetWidth - b.offsetWidth)) : full;
    b.style.width = was.width;
    b.getBoundingClientRect();
    b.style.transition = was.transition;
    const cut = room > 0 && full > room;
    r.toggleAttribute("data-cut", cut);
    b.style.width = `${cut ? room : full}px`;
  };
  useLayoutEffect(() => {
    const b = box.current;
    if (!b || still) return;
    if (!measured.current) b.style.transition = "none";
    fit.current();
    if (!measured.current) {
      b.getBoundingClientRect();
      b.style.transition = "";
      measured.current = true;
    }
  }, [shown.key, still]);
  useEffect(() => {
    const parent = root.current?.parentElement;
    if (still || !parent || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => fit.current());
    ro.observe(parent);
    return () => ro.disconnect();
  }, [still]);

  return (
    <span ref={root} className={["twirl-tlc", className].filter(Boolean).join(" ")} data-size={size} data-variant={variant} data-done={done || undefined} data-still={still || undefined} role="status" aria-live="polite">
      <style href="twirl-thinking-loader" precedence="default">
        {css}
      </style>
      <span className="twirl-tlc__icon" aria-hidden="true">
        <svg className="twirl-tlc__spinner" viewBox="0 0 16 16">
          {RAYS.map((i) => (
            <line key={i} x1="8" y1="1.75" x2="8" y2="4.75" transform={`rotate(${i * 45} 8 8)`} style={{ animationDelay: `${(i - 8) * 100}ms` }} />
          ))}
        </svg>
        <svg className="twirl-tlc__check" viewBox="0 0 16 16">
          <path d="M3.5 8.4 6.6 11.3 12.5 4.9" pathLength={1} />
        </svg>
      </span>
      <span ref={box} className="twirl-tlc__text">
        {leaving && (
          <span key={leaving.key} className="twirl-tlc__label twirl-tlc__label--out" aria-hidden="true" dir="auto" onAnimationEnd={() => setLeaving(null)}>
            {leaving.text}
          </span>
        )}
        <span key={shown.key} ref={current} className={["twirl-tlc__label", shown.key > 0 && "twirl-tlc__label--in", !done && "twirl-tlc__shine"].filter(Boolean).join(" ")} data-text={shown.text} title={shown.text} dir="auto">
          {shown.text}
        </span>
      </span>
    </span>
  );
}

const css = /* css */ `
.twirl-tlc {
  --twirl-tlc-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-tlc-text: var(--twirl-muted, rgba(0, 0, 0, 0.61));
  --twirl-tlc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-tlc-bg: var(--twirl-card, #ffffff);
  --twirl-tlc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-tlc-shine: rgba(255, 255, 255, 0.82);
  --twirl-tlc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --twirl-tlc-h: 32px;
  --twirl-tlc-font: 13px;
  --twirl-tlc-lh: 20px;
  --twirl-tlc-icon: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  height: var(--twirl-tlc-h);
  padding: 0 10px 0 8px;
  border-radius: calc(var(--twirl-radius, 7px) + 1px);
  background: var(--twirl-tlc-bg);
  box-shadow: var(--twirl-tlc-shadow);
  color: var(--twirl-tlc-text);
  font-family: inherit;
  font-size: var(--twirl-tlc-font);
  font-weight: 500;
  line-height: var(--twirl-tlc-lh);
  max-width: 100%;
  vertical-align: middle;
  -webkit-font-smoothing: antialiased;
}
.twirl-tlc[data-size="sm"] { --twirl-tlc-h: 26px; --twirl-tlc-font: 12px; --twirl-tlc-lh: 16px; --twirl-tlc-icon: 14px; gap: 5px; padding: 0 8px 0 6px; }
.twirl-tlc[data-variant="plain"] { height: auto; padding: 0; background: none; box-shadow: none; }
.twirl-tlc__icon { position: relative; flex: none; width: var(--twirl-tlc-icon); height: var(--twirl-tlc-icon); }
.twirl-tlc__icon svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; transition: opacity 240ms ease, transform 420ms var(--twirl-tlc-ease); }
.twirl-tlc__spinner line { stroke: var(--twirl-tlc-accent); stroke-width: 1.1; stroke-linecap: round; opacity: 0.2; animation: twirl-tlc-ray 800ms linear infinite; }
.twirl-tlc__check { opacity: 0; transform: scale(0.6); fill: none; stroke: var(--twirl-tlc-accent); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
.twirl-tlc__check path { stroke-dasharray: 1; stroke-dashoffset: 1; }
.twirl-tlc[data-done] .twirl-tlc__spinner { opacity: 0; transform: scale(0.6) rotate(-45deg); }
.twirl-tlc[data-done] .twirl-tlc__check { opacity: 1; transform: none; }
.twirl-tlc[data-done] .twirl-tlc__check path { animation: twirl-tlc-draw 360ms var(--twirl-tlc-ease) 120ms forwards; }
.twirl-tlc__text { position: relative; display: block; min-width: 0; height: var(--twirl-tlc-lh); overflow: hidden; transition: width 460ms var(--twirl-tlc-ease); }
.twirl-tlc__label { position: absolute; top: 0; left: 0; line-height: var(--twirl-tlc-lh); white-space: nowrap; }
.twirl-tlc[data-still] .twirl-tlc__text { width: auto; transition: none; }
.twirl-tlc[data-still] .twirl-tlc__label { position: static; display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.twirl-tlc[data-cut] .twirl-tlc__label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.twirl-tlc[data-done] .twirl-tlc__label { color: var(--twirl-tlc-ink); }
.twirl-tlc__label--in { animation: twirl-tlc-in 460ms var(--twirl-tlc-ease) both; }
.twirl-tlc__label--out { animation: twirl-tlc-out 320ms var(--twirl-tlc-ease) both; }
.twirl-tlc__shine::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--twirl-tlc-shine) 50%, transparent 62%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  animation: twirl-tlc-sweep 1.6s linear infinite;
  pointer-events: none;
}
@keyframes twirl-tlc-ray { 0% { opacity: 1; } 100% { opacity: 0.2; } }
@keyframes twirl-tlc-in { from { opacity: 0; transform: translateY(70%); filter: blur(3px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes twirl-tlc-out { from { opacity: 1; transform: none; filter: none; } to { opacity: 0; transform: translateY(-70%); filter: blur(3px); } }
@keyframes twirl-tlc-draw { to { stroke-dashoffset: 0; } }
@keyframes twirl-tlc-sweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@media (prefers-reduced-motion: reduce) {
  .twirl-tlc *, .twirl-tlc *::after { animation-duration: 1ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
  .twirl-tlc__spinner line { opacity: 0.6; }
  .twirl-tlc__shine::after { display: none; }
  .twirl-tlc__check path { stroke-dashoffset: 0; }
}
:where(.dark, [data-theme="dark"]) .twirl-tlc {
  --twirl-tlc-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-tlc-text: var(--twirl-muted, rgba(255, 255, 255, 0.62));
  --twirl-tlc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-tlc-bg: var(--twirl-card, #1c1c1e);
  --twirl-tlc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4);
  --twirl-tlc-shine: #ffffff;
}
`;
