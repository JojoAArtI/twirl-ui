"use client";

import { useState } from "react";

/*
 * Decision Inbox – open decisions with two quick answers each, in one card, in a single self-contained file.
 * Answering confirms it briefly, then folds it away, opens the next folded one and the count goes down.
 * The styles are injected below, so no extra files are needed.
 */

export type Decision = {
  id: string;
  title: string;
  /** Short context under the title */
  detail?: string;
  /** Main answer, shown as the dark button */
  primary: string;
  /** Other answer, shown as the light button */
  secondary: string;
  /** Starts folded to one muted line – click to open */
  collapsed?: boolean;
};

export type DecisionInboxProps = {
  decisions?: Decision[];
  /** Called with the decision and the chosen answer */
  onDecide?: (decision: Decision, answer: "primary" | "secondary") => void;
  className?: string;
};

const DEMO: Decision[] = [
  { id: "refund", title: "Refund $240 to Northwind?", detail: "Charged twice for the March invoice. The agent found the duplicate.", primary: "Refund", secondary: "Ask finance" },
  { id: "deploy", title: "Ship the pricing page to production?", detail: "All checks passed. Preview reviewed by 2 people.", primary: "Ship it", secondary: "Hold", collapsed: true },
  { id: "email", title: "Send the renewal reminder to 38 accounts?", primary: "Send", secondary: "Edit first", collapsed: true },
];

type State = { open: boolean; answered?: string; gone?: boolean };

export function DecisionInbox({ decisions = DEMO, onDecide, className }: DecisionInboxProps) {
  const [state, setState] = useState<Record<string, State>>(() => Object.fromEntries(decisions.map((d) => [d.id, { open: !d.collapsed }])));
  const patch = (id: string, next: Partial<State>) => setState((s) => ({ ...s, [id]: { ...s[id], ...next } }));
  const open = decisions.filter((d) => !state[d.id]?.answered).length;

  const decide = (d: Decision, answer: "primary" | "secondary") => {
    patch(d.id, { answered: answer === "primary" ? d.primary : d.secondary });
    onDecide?.(d, answer);
    // Show the confirmation for a moment, then fold the row away and open the next folded one
    window.setTimeout(() => {
      setState((s) => {
        const next = { ...s, [d.id]: { ...s[d.id], gone: true } };
        const folded = decisions.find((x) => x.id !== d.id && !next[x.id]?.open && !next[x.id]?.answered);
        if (folded) next[folded.id] = { ...next[folded.id], open: true };
        return next;
      });
    }, 1100);
  };

  return (
    <>
      <style href="twirl-decision-inbox" precedence="default">
        {css}
      </style>
      <section className={["twirl-dic", className].filter(Boolean).join(" ")} data-clear={open === 0 || undefined}>
        <header className="twirl-dic__head" aria-live="polite">
          {open > 0 ? (
            <>
              <AlertIcon />
              <span key={open}>
                {open} {open === 1 ? "needs" : "need"} your input
              </span>
            </>
          ) : (
            <>
              <DoneIcon />
              <span key="done">All caught up</span>
            </>
          )}
        </header>
        <div>
          {decisions.map((d) => {
            const s = state[d.id] ?? { open: true };
            return (
              <div key={d.id} className="twirl-dic__row" data-gone={s.gone || undefined} inert={s.gone}>
                <div className="twirl-dic__row-inner">
                  <div className="twirl-dic__item" data-open={s.open || undefined}>
                    {s.open ? (
                      <p className="twirl-dic__title" dir="auto">{d.title}</p>
                    ) : (
                      <button type="button" className="twirl-dic__title twirl-dic__title--folded" dir="auto" title={d.title} onClick={() => patch(d.id, { open: true })}>
                        {d.title}
                      </button>
                    )}
                    <div className="twirl-dic__body" data-open={s.open || undefined}>
                      <div className="twirl-dic__body-inner">
                        {d.detail && <p className="twirl-dic__detail" dir="auto">{d.detail}</p>}
                        <div className="twirl-dic__actions">
                          {s.answered ? (
                            <span className="twirl-dic__done" role="status">
                              <DoneIcon />
                              <span dir="auto">{s.answered}</span>
                            </span>
                          ) : (
                            <>
                              <button type="button" className="twirl-dic__btn twirl-dic__btn--primary" dir="auto" onClick={() => decide(d, "primary")}>{d.primary}</button>
                              <button type="button" className="twirl-dic__btn" dir="auto" onClick={() => decide(d, "secondary")}>{d.secondary}</button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <p className="twirl-dic__empty">Nothing waiting on you – new decisions show up here.</p>
        </div>
      </section>
    </>
  );
}

// Solid glyphs – the cut-out mark takes the card color, so it works in dark mode too
const AlertIcon = () => (
  <svg className="twirl-dic__glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M6.7 2.3a1.5 1.5 0 0 1 2.6 0l5.4 9.4A1.5 1.5 0 0 1 13.4 14H2.6a1.5 1.5 0 0 1-1.3-2.3Z" fill="currentColor" />
    <path className="twirl-dic__cut" d="M8 5.8v3.2" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    <circle className="twirl-dic__cut-dot" cx="8" cy="11.3" r="0.8" />
  </svg>
);
const DoneIcon = () => (
  <svg className="twirl-dic__glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" fill="currentColor" />
    <path className="twirl-dic__cut" d="m5.3 8.2 1.8 1.8 3.6-3.8" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const css = /* css */ `
.twirl-dic {
  --twirl-dic-card: var(--twirl-card, #ffffff);
  --twirl-dic-strong: var(--twirl-fg, #000000);
  --twirl-dic-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-dic-text: var(--twirl-muted, rgba(0, 0, 0, 0.61));
  --twirl-dic-muted: var(--twirl-muted, rgba(0, 0, 0, 0.45));
  --twirl-dic-line: var(--twirl-border, rgba(0, 0, 0, 0.06));
  --twirl-dic-wash: rgba(0, 0, 0, 0.03);
  --twirl-dic-alert: var(--twirl-accent, #ff5a1f);
  --twirl-dic-ok: #1e8a4f;
  --twirl-dic-ok-bg: color-mix(in srgb, #5fc88a 12%, transparent);
  --twirl-dic-solid: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-dic-on-solid: #fcfcfc;
  --twirl-dic-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-dic-shadow-hover: 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --twirl-dic-ease: cubic-bezier(0.22, 1, 0.36, 1);
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  overflow: hidden;
  border-radius: calc(var(--twirl-radius, 7px) + 4px);
  background: var(--twirl-dic-card);
  box-shadow: var(--twirl-dic-shadow);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--twirl-dic-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.twirl-dic *, .twirl-dic *::before, .twirl-dic *::after { box-sizing: border-box; }
:where(.twirl-dic) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.twirl-dic) svg { display: block; flex: none; }
.twirl-dic__cut { stroke: var(--twirl-dic-card); }
.twirl-dic__cut-dot { fill: var(--twirl-dic-card); }
.twirl-dic__head { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-bottom: 0.5px solid var(--twirl-dic-line); font-weight: 500; }
.twirl-dic__head .twirl-dic__glyph { color: var(--twirl-dic-alert); animation: twirl-dic-pop 360ms var(--twirl-dic-ease) both; }
.twirl-dic[data-clear] .twirl-dic__head .twirl-dic__glyph { color: var(--twirl-dic-ok); }
.twirl-dic__head span { animation: twirl-dic-in 320ms var(--twirl-dic-ease) both; }
.twirl-dic__row { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 460ms var(--twirl-dic-ease), opacity 300ms ease; }
.twirl-dic__row[data-gone] { grid-template-rows: 0fr; opacity: 0; }
.twirl-dic__row-inner { min-height: 0; overflow: hidden; }
.twirl-dic__row + .twirl-dic__row .twirl-dic__item { border-top: 0.5px solid var(--twirl-dic-line); }
.twirl-dic__row[data-gone] + .twirl-dic__row .twirl-dic__item { border-top-color: transparent; }
.twirl-dic__item { padding: 14px 16px 16px; }
.twirl-dic__item:not([data-open]) { padding: 0; }
.twirl-dic__title { display: block; width: 100%; margin: 0; font-weight: 500; text-align: start; color: var(--twirl-dic-strong); overflow-wrap: anywhere; }
:where(.twirl-dic) .twirl-dic__title--folded { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; padding: 14px 16px; font-weight: 400; color: var(--twirl-dic-muted); transition: color 140ms ease, background-color 140ms ease; }
.twirl-dic__title--folded:hover { background: var(--twirl-dic-wash); color: var(--twirl-dic-ink); }
.twirl-dic__body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 420ms var(--twirl-dic-ease); }
.twirl-dic__body[data-open] { grid-template-rows: 1fr; }
.twirl-dic__body-inner { min-height: 0; overflow: hidden; margin: 0 -4px -4px; padding: 0 4px 4px; }
.twirl-dic__detail { margin: 2px 0 0; color: var(--twirl-dic-text); overflow-wrap: anywhere; }
.twirl-dic__actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 28px; margin-top: 12px; }
.twirl-dic__btn { display: inline-flex; align-items: center; justify-content: center; max-width: 100%; min-height: 28px; padding: 4px 10px; border-radius: calc(var(--twirl-radius, 7px) - 1px); font-weight: 500; transition: opacity 140ms ease, box-shadow 140ms ease, transform 160ms var(--twirl-dic-ease); }
:where(.twirl-dic) .twirl-dic__btn { background: var(--twirl-dic-card); box-shadow: var(--twirl-dic-shadow); color: var(--twirl-dic-strong); }
.twirl-dic__btn:hover { box-shadow: var(--twirl-dic-shadow-hover); }
.twirl-dic__btn:active { transform: scale(0.97); }
:where(.twirl-dic) .twirl-dic__btn--primary { background: var(--twirl-dic-solid); box-shadow: none; color: var(--twirl-dic-on-solid); }
.twirl-dic__btn--primary:hover { opacity: 0.88; box-shadow: none; }
.twirl-dic__done { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 4px 10px 4px 8px; border-radius: 6px; background: var(--twirl-dic-ok-bg); font-weight: 500; color: var(--twirl-dic-ok); animation: twirl-dic-in 360ms var(--twirl-dic-ease); }
.twirl-dic__empty { display: none; margin: 0; padding: 14px 16px; color: var(--twirl-dic-muted); }
.twirl-dic[data-clear] .twirl-dic__empty { display: block; animation: twirl-dic-in 420ms var(--twirl-dic-ease) 300ms both; }
@keyframes twirl-dic-in { from { opacity: 0; transform: translateY(3px); } }
@keyframes twirl-dic-pop { from { opacity: 0; transform: scale(0.6); } }
@media (pointer: coarse) { .twirl-dic__btn, .twirl-dic__done { min-height: 36px; padding: 8px 14px; } }
@media (prefers-reduced-motion: reduce) {
  .twirl-dic__row, .twirl-dic__body { transition: none; }
  .twirl-dic__done, .twirl-dic__empty, .twirl-dic__head .twirl-dic__glyph, .twirl-dic__head span { animation: none !important; }
}
:where(.dark, [data-theme="dark"]) .twirl-dic {
  --twirl-dic-card: var(--twirl-card, #1c1c1e);
  --twirl-dic-strong: var(--twirl-fg, #ffffff);
  --twirl-dic-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-dic-text: var(--twirl-muted, rgba(255, 255, 255, 0.62));
  --twirl-dic-muted: var(--twirl-muted, rgba(255, 255, 255, 0.46));
  --twirl-dic-line: var(--twirl-border, rgba(255, 255, 255, 0.08));
  --twirl-dic-wash: rgba(255, 255, 255, 0.04);
  --twirl-dic-alert: var(--twirl-accent, #ff5a1f);
  --twirl-dic-ok: #5fc88a;
  --twirl-dic-ok-bg: color-mix(in srgb, #7dcf9f 14%, transparent);
  --twirl-dic-solid: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-dic-on-solid: #161618;
  --twirl-dic-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --twirl-dic-shadow-hover: 0 0 0 0.5px rgba(255, 255, 255, 0.16), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
`;
