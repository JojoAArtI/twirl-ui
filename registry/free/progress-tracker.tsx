"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Progress Tracker – a checklist with a progress bar, in a single self-contained file.
 * One card with hairline shadows, quiet type, a thin accent bar and checks that pop and draw themselves.
 * The styles are injected below, so no extra files are needed.
 */

export type ProgressStep = {
  id: string;
  label: string;
  done?: boolean;
  /** Small icon on the right, e.g. the app the step belongs to */
  icon?: ReactNode;
};

export type ProgressTrackerProps = {
  title?: string;
  steps?: ProgressStep[];
  /** Ticks the open steps one after another, then starts over – stops as soon as someone interacts */
  autoPlay?: boolean;
  /** Pause between two automatic steps, in ms */
  interval?: number;
  onChange?: (steps: ProgressStep[]) => void;
  className?: string;
};

const DEMO: ProgressStep[] = [
  { id: "account", label: "Create your account", done: true },
  { id: "invite", label: "Invite your team" },
  { id: "connect", label: "Connect a data source" },
  { id: "agent", label: "Set up your first agent" },
  { id: "ship", label: "Ship it to production" },
];

export function ProgressTracker({ title = "Getting started", steps: initial = DEMO, autoPlay = true, interval = 2200, onChange, className }: ProgressTrackerProps) {
  const [done, setDone] = useState(() => new Set(initial.filter((s) => s.done).map((s) => s.id)));
  const [playing, setPlaying] = useState(autoPlay);
  useEffect(() => setPlaying(autoPlay), [autoPlay]);

  // Steps added later bring their own done state; steps that go away no longer count
  const seen = useRef(new Set(initial.map((s) => s.id)));
  const ids = initial.map((s) => s.id).join("|");
  useEffect(() => {
    const fresh = initial.filter((s) => !seen.current.has(s.id));
    fresh.forEach((s) => seen.current.add(s.id));
    if (fresh.some((s) => s.done)) setDone((prev) => new Set([...prev, ...fresh.filter((s) => s.done).map((s) => s.id)]));
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = initial.length;
  const count = initial.filter((s) => done.has(s.id)).length;
  const progress = total ? count / total : 0;

  const toggle = (id: string) => {
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDone(next);
    onChange?.(initial.map((s) => ({ ...s, done: next.has(s.id) })));
  };

  // Auto play: tick the next open step; when all are done, start over
  useEffect(() => {
    if (!playing) return;
    const open = initial.find((s) => !done.has(s.id));
    const t = window.setTimeout(() => {
      if (open) toggle(open.id);
      else setDone(new Set(initial.filter((s) => s.done).map((s) => s.id)));
    }, open ? interval : interval * 2);
    return () => clearTimeout(t);
  }, [playing, done]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={["twirl-progressc", className].filter(Boolean).join(" ")} data-complete={count === total || undefined} onPointerDown={() => setPlaying(false)} onKeyDown={() => setPlaying(false)}>
      <style href="twirl-progress-tracker" precedence="default">
        {css}
      </style>
      <div className="twirl-progressc__head">
        <h3 className="twirl-progressc__title" dir="auto" title={title}>
          {title}
        </h3>
        <span className="twirl-progressc__count" aria-hidden="true">
          <span className="twirl-progressc__digit" key={count}>
            {num.format(count)}
          </span>
          /{num.format(total)}
        </span>
      </div>
      <div className="twirl-progressc__bar" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-valuetext={`${num.format(count)} of ${num.format(total)} done`}>
        <span className="twirl-progressc__fill" style={{ transform: `scaleX(${progress})` }}>
          {/* A new key replays the shine each time progress grows */}
          <span className="twirl-progressc__shine" key={count} />
        </span>
      </div>
      <ul className="twirl-progressc__list">
        {initial.map((step, index) => {
          const checked = done.has(step.id);
          return (
            <li key={step.id} style={{ animationDelay: `${180 + Math.min(index, 12) * 90}ms` }}>
              <button type="button" role="checkbox" aria-checked={checked} className="twirl-progressc__step" onClick={() => toggle(step.id)}>
                <span className="twirl-progressc__check" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M6.5 12.5l3.5 3.5 7.5-8" pathLength={1} />
                  </svg>
                </span>
                <span className="twirl-progressc__label" title={step.label || undefined}>
                  <span dir="auto">{step.label || "\u00a0"}</span>
                </span>
                {step.icon && (
                  <span className="twirl-progressc__icon" aria-hidden="true">
                    {step.icon}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const num = new Intl.NumberFormat("en");

const css = /* css */ `
.twirl-progressc {
  --twirl-pgc-card: var(--twirl-card, #ffffff);
  --twirl-pgc-strong: var(--twirl-fg, #000000);
  --twirl-pgc-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-pgc-muted: var(--twirl-muted, rgba(0, 0, 0, 0.45));
  --twirl-pgc-faint: rgba(0, 0, 0, 0.27);
  --twirl-pgc-icon: var(--twirl-muted, rgba(0, 0, 0, 0.447));
  --twirl-pgc-ring: rgba(0, 0, 0, 0.2);
  --twirl-pgc-track: rgba(0, 0, 0, 0.06);
  --twirl-pgc-hover: rgba(0, 0, 0, 0.03);
  --twirl-pgc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-pgc-on-accent: #ffffff;
  --twirl-pgc-shine: rgba(255, 255, 255, 0.82);
  --twirl-pgc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-pgc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  container-type: inline-size;
  box-sizing: border-box;
  width: 100%;
  max-width: 340px;
  padding: 14px 6px 6px;
  background: var(--twirl-pgc-card);
  border-radius: calc(var(--twirl-radius, 7px) + 4px);
  box-shadow: var(--twirl-pgc-shadow);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--twirl-pgc-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
  animation: twirl-progressc-in 520ms var(--twirl-pgc-ease) both;
}
.twirl-progressc *, .twirl-progressc *::before, .twirl-progressc *::after { box-sizing: border-box; }
:where(.twirl-progressc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.twirl-progressc__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 10px; }
.twirl-progressc__title { margin: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--twirl-pgc-strong); font-size: 15px; font-weight: 500; line-height: 24px; }
.twirl-progressc__count { font-size: 12px; line-height: 16px; color: var(--twirl-pgc-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.twirl-progressc__digit { display: inline-block; color: var(--twirl-pgc-ink); animation: twirl-progressc-roll 560ms var(--twirl-pgc-ease); }
.twirl-progressc__bar { position: relative; height: 4px; margin: 10px 10px 8px; border-radius: 2px; background: var(--twirl-pgc-track); overflow: hidden; }
.twirl-progressc__fill { position: absolute; inset: 0; border-radius: inherit; background: var(--twirl-pgc-accent); transform-origin: 0 50%; overflow: hidden; transition: transform 1100ms var(--twirl-pgc-ease); }
.twirl-progressc__shine { position: absolute; inset: 0; background: linear-gradient(90deg, transparent 30%, var(--twirl-pgc-shine) 50%, transparent 70%) 0 0 / 220% 100% no-repeat; animation: twirl-progressc-shine 1400ms ease-out both; }
.twirl-progressc__list { display: grid; grid-template-columns: minmax(0, 1fr); margin: 0; padding: 0; list-style: none; }
.twirl-progressc__list > li { position: relative; animation: twirl-progressc-row-in 640ms var(--twirl-pgc-ease) both; }
.twirl-progressc__step { display: flex; align-items: center; gap: 10px; width: 100%; padding: 6px 10px; border-radius: 6px; text-align: left; transition: background-color 90ms ease-out; }
.twirl-progressc__step:hover { background: var(--twirl-pgc-hover); }
.twirl-progressc__check { position: relative; flex: none; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--twirl-pgc-ring); transition: background-color 220ms var(--twirl-pgc-ease), box-shadow 220ms var(--twirl-pgc-ease); }
.twirl-progressc__check svg { width: 12px; height: 12px; fill: none; stroke: var(--twirl-pgc-on-accent); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 120ms ease-in; }
.twirl-progressc__step[aria-checked="true"] .twirl-progressc__check { background: var(--twirl-pgc-accent); box-shadow: inset 0 0 0 1px transparent; animation: twirl-progressc-pop 560ms var(--twirl-pgc-ease); }
.twirl-progressc__step[aria-checked="true"] .twirl-progressc__check svg { stroke-dashoffset: 0; transition: stroke-dashoffset 420ms var(--twirl-pgc-ease) 160ms; }
.twirl-progressc__label { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 300ms ease; }
.twirl-progressc__label > span { background: linear-gradient(var(--twirl-pgc-faint), var(--twirl-pgc-faint)) 0 60% / 0% 1px no-repeat; transition: background-size 380ms var(--twirl-pgc-ease); }
.twirl-progressc__step[aria-checked="true"] .twirl-progressc__label { color: var(--twirl-pgc-muted); }
.twirl-progressc__step[aria-checked="true"] .twirl-progressc__label > span { background-size: 100% 1px; transition: background-size 620ms var(--twirl-pgc-ease) 220ms; }
.twirl-progressc__icon { flex: none; display: grid; place-items: center; width: 16px; height: 16px; overflow: hidden; color: var(--twirl-pgc-icon); transition: opacity 300ms ease; }
.twirl-progressc__step[aria-checked="true"] .twirl-progressc__icon { opacity: 0.45; }
@media (pointer: coarse) { .twirl-progressc__step { padding-top: 10px; padding-bottom: 10px; } }
@keyframes twirl-progressc-pop { 0% { transform: scale(0.9); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }
@keyframes twirl-progressc-in { from { opacity: 0; transform: translateY(8px); } }
@keyframes twirl-progressc-row-in { from { opacity: 0; filter: blur(3px); transform: translateY(8px); } }
@keyframes twirl-progressc-roll { from { opacity: 0; transform: translateY(60%); } to { opacity: 1; transform: none; } }
@keyframes twirl-progressc-shine { from { background-position: 120% 0; opacity: 1; } to { background-position: -20% 0; opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .twirl-progressc, .twirl-progressc *, .twirl-progressc *::before, .twirl-progressc *::after { animation: none !important; transition-duration: 1ms !important; transition-delay: 0ms !important; }
}
:where(.dark, [data-theme="dark"]) .twirl-progressc {
  --twirl-pgc-card: var(--twirl-card, #1c1c1e);
  --twirl-pgc-strong: var(--twirl-fg, #ffffff);
  --twirl-pgc-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-pgc-muted: var(--twirl-muted, rgba(255, 255, 255, 0.46));
  --twirl-pgc-faint: rgba(255, 255, 255, 0.3);
  --twirl-pgc-icon: var(--twirl-muted, rgba(255, 255, 255, 0.5));
  --twirl-pgc-ring: rgba(255, 255, 255, 0.24);
  --twirl-pgc-track: rgba(255, 255, 255, 0.08);
  --twirl-pgc-hover: rgba(255, 255, 255, 0.04);
  --twirl-pgc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-pgc-shine: #ffffff;
  --twirl-pgc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
`;
