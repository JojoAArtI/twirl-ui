"use client";

import { useLayoutEffect, useRef, useState } from "react";

/*
 * Notification Stack – notices stacked behind each other, in a single self-contained file.
 * Only the front card can be read; the others peek out below it. Dismissing the front card slides it away and
 * the next one moves up – one notice at a time. The styles are injected below, so no extra files are needed.
 */

export type NoticePattern = "orbit" | "grid" | "rays";

export type Notice = {
  id: string;
  /** Small label in the pill, e.g. "Notice" */
  badge?: string;
  title: string;
  text: string;
  action?: { label: string; href?: string; onClick?: () => void; external?: boolean };
  /** Line art in the top-right corner */
  pattern?: NoticePattern;
};

export type NotificationStackProps = {
  notices?: Notice[];
  /** Called after a notice was dismissed */
  onDismiss?: (notice: Notice) => void;
  className?: string;
};

const DEMO: Notice[] = [
  { id: "n1", badge: "New", title: "Agents can now run on a schedule", text: "Pick a time, and your agent wakes up, does the work and posts a summary.", action: { label: "Set a schedule" }, pattern: "orbit" },
  { id: "n2", badge: "Tip", title: "Press ⌘K for anything", text: "Jump to any page, run any action or ask the assistant.", action: { label: "Try it" }, pattern: "grid" },
  { id: "n3", badge: "Update", title: "Usage limits doubled", text: "Every plan now gets twice the runs per month, at no extra cost.", action: { label: "Read the changelog", href: "#", external: true }, pattern: "rays" },
];

const PEEK = 12; // how far each card behind peeks out below the one in front, in px

export function NotificationStack({ notices = DEMO, onDismiss, className }: NotificationStackProps) {
  const [items, setItems] = useState(notices);
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  // New notices from the parent join the stack; dismissed ones stay gone
  const removed = useRef(new Set<string>());
  const [given, setGiven] = useState(notices);
  if (notices !== given) {
    setGiven(notices);
    setItems(notices.filter((n) => !removed.current.has(n.id)));
  }
  const [heights, setHeights] = useState<Record<string, number>>({});
  const refs = useRef(new Map<string, HTMLElement>());

  const visible = items.filter((n) => !leaving.has(n.id));
  const behind = Math.min(visible.length - 1, 2);

  // The front card's height sets the height of the stack
  useLayoutEffect(() => {
    const measure = () => {
      const next: Record<string, number> = {};
      refs.current.forEach((el, id) => (next[id] = el.scrollHeight + el.offsetHeight - el.clientHeight));
      setHeights(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    refs.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [items]);

  const dismiss = (notice: Notice) => {
    setLeaving((s) => new Set(s).add(notice.id));
    onDismiss?.(notice);
    window.setTimeout(() => {
      removed.current.add(notice.id);
      setItems((list) => list.filter((n) => n.id !== notice.id));
      setLeaving((s) => {
        const next = new Set(s);
        next.delete(notice.id);
        return next;
      });
    }, 320);
  };

  const front = visible[0] ? heights[visible[0].id] ?? 0 : 0;

  return (
    <>
      <style href="twirl-notification-stack" precedence="default">
        {css}
      </style>
      <section className={["twirl-nsc", className].filter(Boolean).join(" ")} aria-label="Notifications" style={{ height: visible.length ? front + behind * PEEK : 0 }}>
        {items.map((notice) => {
          const i = visible.findIndex((n) => n.id === notice.id);
          const gone = i === -1;
          const depth = Math.max(0, i);
          if (!gone && depth > 3) return null;
          const isBehind = !gone && depth > 0;
          // Cards behind line up on the front card's bottom edge, a little lower and smaller each
          const y = gone || depth === 0 ? 0 : front - Math.min(heights[notice.id] ?? front, front) + Math.min(depth, 2) * PEEK;
          const scale = gone ? 1 : 1 - Math.min(depth, 2) * 0.05;
          return (
            <article
              key={notice.id}
              ref={(el) => {
                if (el) refs.current.set(notice.id, el);
                else refs.current.delete(notice.id);
              }}
              className="twirl-nsc__card"
              data-depth={gone ? undefined : depth}
              data-leaving={gone || undefined}
              aria-labelledby={`${notice.id}-title`}
              aria-hidden={isBehind || undefined}
              inert={isBehind || gone}
              style={{ zIndex: gone ? 10 : 10 - depth, transform: gone ? undefined : `translateY(${y}px) scale(${scale})`, opacity: depth > 2 ? 0 : undefined, maxHeight: isBehind && front ? front : undefined }}
            >
              <Pattern kind={notice.pattern ?? "orbit"} />
              <div className="twirl-nsc__body">
                <div className="twirl-nsc__top">
                  {notice.badge ? <span className="twirl-nsc__badge" dir="auto">{notice.badge}</span> : <span />}
                  <button type="button" className="twirl-nsc__close" aria-label={`Dismiss ${notice.title}`} onClick={() => dismiss(notice)}>
                    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true">
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </button>
                </div>
                <h3 id={`${notice.id}-title`} className="twirl-nsc__title" dir="auto">{notice.title}</h3>
                <p className="twirl-nsc__text" dir="auto">{notice.text}</p>
                {notice.action &&
                  (notice.action.href ? (
                    <a className="twirl-nsc__btn" dir="auto" href={notice.action.href} onClick={notice.action.onClick} {...(notice.action.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {notice.action.label}
                      {notice.action.external && (
                        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 11 11 5M6 5h5v5" />
                        </svg>
                      )}
                    </a>
                  ) : (
                    <button type="button" className="twirl-nsc__btn" dir="auto" onClick={notice.action.onClick}>{notice.action.label}</button>
                  ))}
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}

/** Quiet line art for the top-right corner – fades out towards the text */
function Pattern({ kind }: { kind: NoticePattern }) {
  return (
    <svg className="twirl-nsc__pattern" viewBox="0 0 220 160" fill="none" aria-hidden="true">
      {kind === "orbit" && (
        <>
          <circle cx="190" cy="10" r="46" />
          <circle cx="190" cy="10" r="86" />
          <circle cx="190" cy="10" r="128" />
          <path d="M60 160 220 0M0 58h220M150 0v160" />
          <circle cx="150" cy="58" r="3.5" className="twirl-nsc__dot" />
        </>
      )}
      {kind === "grid" && (
        <>
          {[30, 60, 90, 120, 150, 180, 210].map((x) => <path key={`x${x}`} d={`M${x} 0v160`} />)}
          {[20, 50, 80, 110, 140].map((y) => <path key={`y${y}`} d={`M0 ${y}h220`} />)}
          <rect x="150" y="50" width="30" height="30" className="twirl-nsc__fill" />
          <circle cx="180" cy="50" r="3.5" className="twirl-nsc__dot" />
        </>
      )}
      {kind === "rays" && (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M210 6 L${210 - Math.cos((i * Math.PI) / 16) * 230} ${6 + Math.sin((i * Math.PI) / 16) * 230}`} />)}
          <path d="M120 6a90 90 0 0 0 90 90" />
          <circle cx="146" cy="70" r="3.5" className="twirl-nsc__dot" />
        </>
      )}
    </svg>
  );
}

const css = /* css */ `
.twirl-nsc {
  --twirl-nsc-card: var(--twirl-card, #ffffff);
  --twirl-nsc-strong: var(--twirl-fg, #000000);
  --twirl-nsc-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-nsc-text: var(--twirl-muted, rgba(0, 0, 0, 0.61));
  --twirl-nsc-icon: var(--twirl-muted, rgba(0, 0, 0, 0.447));
  --twirl-nsc-wash: rgba(0, 0, 0, 0.03);
  --twirl-nsc-fill: rgba(0, 0, 0, 0.06);
  --twirl-nsc-art: rgba(0, 0, 0, 0.07);
  --twirl-nsc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-nsc-accent-bg: color-mix(in srgb, var(--twirl-accent, #ff5a1f) 5%, transparent);
  --twirl-nsc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-nsc-shadow-hover: 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --twirl-nsc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  box-sizing: border-box;
  width: 100%;
  max-width: 380px;
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--twirl-nsc-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
  transition: height 460ms var(--twirl-nsc-ease);
}
.twirl-nsc *, .twirl-nsc *::before, .twirl-nsc *::after { box-sizing: border-box; }
:where(.twirl-nsc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.twirl-nsc) svg { flex: none; }
.twirl-nsc__card { position: absolute; top: 0; left: 0; right: 0; overflow: hidden; border-radius: calc(var(--twirl-radius, 7px) + 4px); background: var(--twirl-nsc-card); box-shadow: var(--twirl-nsc-shadow); transform-origin: 50% 100%; transition: transform 460ms var(--twirl-nsc-ease), opacity 300ms ease, box-shadow 300ms ease; }
.twirl-nsc__card > * { transition: opacity 260ms ease; }
.twirl-nsc__card:not([data-depth="0"]) > * { opacity: 0; }
.twirl-nsc__card[data-leaving] { opacity: 0; transform: translateX(40px) scale(0.98) !important; transition: transform 320ms var(--twirl-nsc-ease), opacity 240ms ease; }
.twirl-nsc__pattern { position: absolute; top: 0; right: 0; width: 220px; height: 160px; stroke: var(--twirl-nsc-art); stroke-width: 0.75; pointer-events: none; -webkit-mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%); mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%); }
.twirl-nsc__dot { fill: var(--twirl-nsc-accent); stroke: none; }
.twirl-nsc__fill { fill: var(--twirl-nsc-accent-bg); }
.twirl-nsc__body { position: relative; padding: 12px 12px 16px 16px; }
.twirl-nsc__top { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; margin-bottom: 8px; }
.twirl-nsc__badge { padding: 2px 6px; border-radius: 5px; background: var(--twirl-nsc-fill); font-size: 10px; font-weight: 500; line-height: 16px; letter-spacing: 0.5px; text-transform: uppercase; color: var(--twirl-nsc-text); white-space: nowrap; }
.twirl-nsc__close { display: grid; flex: none; place-items: center; width: 28px; height: 28px; border-radius: 6px; transition: background-color 140ms ease, color 140ms ease; }
:where(.twirl-nsc) .twirl-nsc__close { color: var(--twirl-nsc-icon); }
.twirl-nsc__close:hover { background: var(--twirl-nsc-wash); color: var(--twirl-nsc-ink); }
.twirl-nsc__title { margin: 0; padding-right: 4px; font-size: 15px; font-weight: 500; line-height: 24px; color: var(--twirl-nsc-strong); overflow-wrap: anywhere; }
.twirl-nsc__text { margin: 2px 0 0; padding-right: 4px; max-width: 38ch; color: var(--twirl-nsc-text); overflow-wrap: anywhere; }
.twirl-nsc__btn { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; max-width: 100%; margin-top: 12px; padding: 4px 10px; border-radius: calc(var(--twirl-radius, 7px) - 1px); font-size: 13px; font-weight: 500; line-height: 20px; text-decoration: none; transition: box-shadow 140ms ease, transform 160ms var(--twirl-nsc-ease); }
:where(.twirl-nsc) .twirl-nsc__btn { background: var(--twirl-nsc-card); box-shadow: var(--twirl-nsc-shadow); color: var(--twirl-nsc-strong); }
.twirl-nsc__btn:hover { box-shadow: var(--twirl-nsc-shadow-hover); }
.twirl-nsc__btn:active { transform: scale(0.97); }
.twirl-nsc__btn svg { color: var(--twirl-nsc-icon); }
@media (pointer: coarse) {
  .twirl-nsc__close { width: 36px; height: 36px; margin: -4px -4px -4px 0; }
  .twirl-nsc__btn { min-height: 36px; padding: 8px 14px; }
}
@media (prefers-reduced-motion: reduce) { .twirl-nsc, .twirl-nsc__card, .twirl-nsc__card > * { transition: none; } }
:where(.dark, [data-theme="dark"]) .twirl-nsc {
  --twirl-nsc-card: var(--twirl-card, #1c1c1e);
  --twirl-nsc-strong: var(--twirl-fg, #ffffff);
  --twirl-nsc-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-nsc-text: var(--twirl-muted, rgba(255, 255, 255, 0.62));
  --twirl-nsc-icon: var(--twirl-muted, rgba(255, 255, 255, 0.46));
  --twirl-nsc-wash: rgba(255, 255, 255, 0.04);
  --twirl-nsc-fill: rgba(255, 255, 255, 0.08);
  --twirl-nsc-art: rgba(255, 255, 255, 0.07);
  --twirl-nsc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-nsc-accent-bg: color-mix(in srgb, var(--twirl-accent, #ff5a1f) 10%, transparent);
  --twirl-nsc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --twirl-nsc-shadow-hover: 0 0 0 0.5px rgba(255, 255, 255, 0.16), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
`;
