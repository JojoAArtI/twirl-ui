"use client";

import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from "react";

/*
 * Tool Call Card – one tool call of an AI agent, in a single self-contained file.
 * The header holds the tool's icon, its name in mono, a short summary and the status: a spinner with a live
 * timer, a check with the duration, or a red "Failed". Click it open for the arguments and the result as
 * highlighted JSON, each with a copy button; long blocks are capped with a fade and "Show all". Errors show
 * the message and a Retry button. ToolCallGroup folds several cards into one line: "Used 3 tools · 2.4s".
 * The styles are injected below, so no extra files are needed.
 */

export type ToolCallStatus = "running" | "success" | "error";

export type ToolCallCardProps = {
  /** Tool name as the agent calls it, shown in mono – e.g. "search_web" */
  name?: string;
  /** Short human summary – e.g. "Searched the web for 'CRM pricing 2026'" */
  summary?: ReactNode;
  /** Icon on the left – defaults to a wrench */
  icon?: ReactNode;
  status?: ToolCallStatus;
  /** Arguments the tool was called with – objects are pretty-printed, JSON strings parsed */
  args?: unknown;
  /** What the tool returned – objects are pretty-printed, JSON strings parsed, other text shown as is */
  result?: unknown;
  /** Error message, shown when status is "error" */
  error?: string;
  /** When the call started (ms since epoch) – the live timer counts from here */
  startedAt?: number;
  /** Final duration in ms – otherwise measured while the card shows "running" */
  duration?: number;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Opens the card when the call fails and closes it again on the next run, unless someone toggled it */
  openOnError?: boolean;
  /** Shows a Retry button next to the error */
  onRetry?: () => void;
  /** Height in px after which arguments and result are capped with a fade and "Show all" */
  maxCodeHeight?: number;
  className?: string;
};

export type ToolCallGroupProps = {
  /** ToolCallCard elements – the group reads their name, icon, status and duration */
  children: ReactNode;
  label?: string;
  runningLabel?: string;
  duration?: number;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const DEMO_ARGS = { query: "CRM pricing 2026", max_results: 5, recency_days: 30 };
const DEMO_RESULT = {
  results: [
    { title: "CRM pricing compared", url: "https://example.com/crm-pricing", score: 0.92 },
    { title: "What teams pay per seat", url: "https://example.com/seats", score: 0.87 },
  ],
  took_ms: 1240,
  cached: false,
};

export function ToolCallCard({
  name = "search_web",
  summary = "Searched the web for 'CRM pricing 2026'",
  icon,
  status = "success",
  args = DEMO_ARGS,
  result = DEMO_RESULT,
  error = "Request timed out after 30s",
  startedAt,
  duration = 1240,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  openOnError = true,
  onRetry,
  maxCodeHeight = 220,
  className,
}: ToolCallCardProps) {
  const id = useId();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  // Open on failure, close again on the next run – only while nobody has toggled it by hand
  const [prevStatus, setPrevStatus] = useState(status);
  const [autoOpened, setAutoOpened] = useState(false);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (openProp === undefined && openOnError) {
      if (status === "error" && !openState) {
        setOpenState(true);
        setAutoOpened(true);
      } else if (prevStatus === "error" && autoOpened) {
        setOpenState(false);
        setAutoOpened(false);
      }
    }
  }

  const measured = useStopwatch(status === "running", startedAt, false);
  const ms = status === "running" ? (measured ?? 0) : (duration ?? measured);
  const announce = status === "running" ? `${name} running` : status === "success" ? `${name} finished` : `${name} failed${error ? `: ${error}` : ""}`;

  return (
    <div className={["twirl-tclc", className].filter(Boolean).join(" ")} data-status={status} data-open={open || undefined}>
      <style href="twirl-tool-call" precedence="default">
        {css}
      </style>
      <span className="twirl-tclc-sr" role="status" aria-live="polite">{announce}</span>
      <button
        type="button"
        className="twirl-tclc__head"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={() => {
          setAutoOpened(false);
          setOpen(!open);
        }}
      >
        <span className="twirl-tclc__icon" aria-hidden="true">{icon ?? <WrenchIcon />}</span>
        <span className="twirl-tclc__main">
          <code className="twirl-tclc__name" title={name}>{name}</code>
          {summary != null && (
            <span className="twirl-tclc__summary" dir="auto" title={typeof summary === "string" ? summary : undefined}>{summary}</span>
          )}
        </span>
        <span className="twirl-tclc__status" key={status}>
          {status === "running" && <Spinner />}
          {status === "success" && (
            <svg className="twirl-tclc__ok" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="7" />
              <path d="M5.1 8.2 7.1 10.1 10.9 6" pathLength={1} />
            </svg>
          )}
          {status === "error" && <ErrorIcon />}
          <span className="twirl-tclc__time">{status === "error" ? "Failed" : ms != null ? formatMs(ms, status === "running") : null}</span>
        </span>
        <Chevron />
      </button>
      <div className="twirl-tclc__body" id={`${id}-body`} inert={!open}>
        <div className="twirl-tclc__clip">
          <div className="twirl-tclc__sections">
            {status === "error" && (
              <div className="twirl-tclc__error">
                <ErrorIcon />
                <p className="twirl-tclc__error-text" dir="auto">{error ?? "The tool call failed."}</p>
                {onRetry && (
                  <button type="button" className="twirl-tclc__retry" onClick={onRetry}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77" />
                      <path d="M2.5 2.5v2.75h2.75" />
                    </svg>
                    Retry
                  </button>
                )}
              </div>
            )}
            {args !== undefined && <CodeSection label="Arguments" value={args} cap={maxCodeHeight} />}
            {status !== "error" && result !== undefined && status !== "running" ? (
              <CodeSection label="Result" value={result} cap={maxCodeHeight} />
            ) : status === "running" ? (
              <div className="twirl-tclc__section">
                <div className="twirl-tclc__section-head"><span className="twirl-tclc__label">Result</span></div>
                <p className="twirl-tclc__pending">Waiting for result…</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ToolCallGroup({ children, label, runningLabel = "Using tools…", duration, defaultOpen = false, open: openProp, onOpenChange, className }: ToolCallGroupProps) {
  const id = useId();
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const calls = Children.toArray(children).filter(isValidElement).map((c) => (c as ReactElement<Partial<ToolCallCardProps>>).props);
  const running = calls.some((c) => c.status === "running");
  const failed = calls.filter((c) => c.status === "error").length;
  const since = calls.reduce<number | undefined>((min, c) => (c.status === "running" && c.startedAt != null && (min == null || c.startedAt < min) ? c.startedAt : min), undefined);
  const measured = useStopwatch(running, since, true);
  const sum = calls.length && calls.every((c) => c.duration != null) ? calls.reduce((t, c) => t + (c.duration ?? 0), 0) : null;
  const ms = running ? measured : (duration ?? sum ?? measured);
  const count = `Used ${calls.length.toLocaleString("en-US")} ${calls.length === 1 ? "tool" : "tools"}`;
  const title = running ? runningLabel : (label ?? count);
  const icons = calls.slice(-3);

  return (
    <div className={["twirl-tclc-group", className].filter(Boolean).join(" ")} data-running={running || undefined} data-open={open || undefined}>
      <style href="twirl-tool-call" precedence="default">
        {css}
      </style>
      <span className="twirl-tclc-sr" role="status" aria-live="polite">{running ? runningLabel : `${count}${failed ? `, ${failed} failed` : ""}`}</span>
      <button
        type="button"
        className="twirl-tclc-group__head"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => {
          if (openProp === undefined) setOpenState(!open);
          onOpenChange?.(!open);
        }}
      >
        <span className="twirl-tclc-group__stack" aria-hidden="true">
          {icons.map((c, i) => (
            <span className="twirl-tclc__icon" key={calls.length - icons.length + i}>{c.icon ?? <WrenchIcon />}</span>
          ))}
        </span>
        <span className="twirl-tclc-group__title" key={running ? "busy" : "done"}>
          <span className={running ? "twirl-tclc-group__label twirl-tclc__shine" : "twirl-tclc-group__label"} data-text={title}>{title}</span>
          {!running && failed > 0 && <span className="twirl-tclc-group__failed">· {failed} failed</span>}
          {ms != null && <span className="twirl-tclc-group__time">· {formatMs(ms, running)}</span>}
        </span>
        <Chevron />
      </button>
      <div className="twirl-tclc__body" id={`${id}-list`} inert={!open}>
        <div className="twirl-tclc__clip">
          <div className="twirl-tclc-group__list">{children}</div>
        </div>
      </div>
    </div>
  );
}

const OPEN_MAX = 640;

function CodeSection({ label, value, cap }: { label: string; value: unknown; cap: number }) {
  const { text, json } = toText(value);
  const pre = useRef<HTMLPreElement>(null);
  const [full, setFull] = useState(false);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = pre.current;
    const inner = el?.firstElementChild;
    if (!el || !inner) return;
    const measure = () => setHeight(el.scrollHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [text]);
  const capped = height > cap + 24;
  return (
    <div className="twirl-tclc__section">
      <div className="twirl-tclc__section-head">
        <span className="twirl-tclc__label">{label}</span>
        <CopyButton text={text} label={label.toLowerCase()} />
      </div>
      <pre ref={pre} className="twirl-tclc__code" data-capped={(capped && !full) || undefined} data-scroll={(capped && full && height > OPEN_MAX) || undefined} style={capped ? { maxHeight: full ? Math.min(height, OPEN_MAX) : cap } : undefined}>
        <code>{json ? highlight(text) : text}</code>
      </pre>
      {capped && (
        <button type="button" className="twirl-tclc__more" aria-expanded={full} onClick={() => setFull(!full)}>
          {full ? "Show less" : "Show all"}
        </button>
      )}
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      className="twirl-tclc__copy"
      data-copied={copied || undefined}
      aria-label={copied ? "Copied" : `Copy ${label}`}
      title={copied ? "Copied" : `Copy ${label}`}
      onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
    >
      <svg className="twirl-tclc__copy-icon" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2" />
        <path d="M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25" />
      </svg>
      <svg className="twirl-tclc__copy-done" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 8.4 6.6 11.3 12.5 4.9" />
      </svg>
    </button>
  );
}

const Spinner = () => (
  <svg className="twirl-tclc__spinner" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 2a6 6 0 0 1 6 6" />
  </svg>
);
const ErrorIcon = () => (
  <svg className="twirl-tclc__err" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="7" />
    <path d="M8 4.9v3.5M8 10.9v.1" />
  </svg>
);
const Chevron = () => (
  <svg className="twirl-tclc__chevron" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M3.5 5.25 6 7.75l2.5-2.5" />
  </svg>
);
const WrenchIcon = () => (
  <svg viewBox="0 0 16 16">
    <path d="M10.2 2.4a3.5 3.5 0 0 0-4.3 4.6L2.6 10.3a1.4 1.4 0 0 0 2 2L7.9 9a3.5 3.5 0 0 0 4.6-4.3l-2 2-1.6-.4-.4-1.6 1.7-2.3Z" />
  </svg>
);

/** Live ms while running, the final value after. accumulate = add up several running stretches. */
function useStopwatch(running: boolean, startedAt: number | undefined, accumulate: boolean) {
  const start = useRef<number | null>(null);
  const base = useRef(0);
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    if (!running) {
      if (start.current !== null) {
        base.current += Date.now() - start.current;
        start.current = null;
        setMs(base.current);
      }
      return;
    }
    if (!accumulate) base.current = 0;
    start.current = startedAt ?? Date.now();
    const tick = () => setMs(base.current + Date.now() - (start.current ?? Date.now()));
    tick();
    const t = window.setInterval(tick, 100);
    return () => window.clearInterval(t);
  }, [running, startedAt, accumulate]);
  return ms;
}

/** 0.4s, 12.3s, 2m 05s, 3h 12m – the live timer always shows tenths below a minute */
function formatMs(ms: number, live: boolean) {
  if (!live && ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  if (ms < 60_000) return `${(Math.floor(ms / 100) / 10).toFixed(1)}s`;
  const s = Math.floor(ms / 1000);
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(s / 3600);
  return h < 24 ? `${h}h ${String(Math.floor(s / 60) % 60).padStart(2, "0")}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}

function toText(value: unknown): { text: string; json: boolean } {
  if (typeof value === "string") {
    const t = value.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        return { text: JSON.stringify(JSON.parse(t), null, 2), json: true };
      } catch {
        /* not JSON – shown as plain text */
      }
    }
    return { text: value, json: false };
  }
  try {
    const s = JSON.stringify(value, null, 2);
    return s === undefined ? { text: String(value), json: false } : { text: s, json: true };
  } catch {
    return { text: String(value), json: false };
  }
}

const TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

function highlight(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] && m[2]) out.push(<span key={m.index} className="twirl-tclc__t-key">{m[1]}</span>, m[2]);
    else out.push(<span key={m.index} className={`twirl-tclc__t-${m[1] ? "str" : /^[tfn]/.test(m[0]) ? "lit" : "num"}`}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const css = /* css */ `
.twirl-tclc, .twirl-tclc-group {
  --twirl-tclc-card: var(--twirl-card, #ffffff);
  --twirl-tclc-strong: var(--twirl-fg, #000000);
  --twirl-tclc-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-tclc-text: var(--twirl-muted, rgba(0, 0, 0, 0.61));
  --twirl-tclc-muted: var(--twirl-muted, rgba(0, 0, 0, 0.45));
  --twirl-tclc-faint: rgba(0, 0, 0, 0.27);
  --twirl-tclc-icon: var(--twirl-muted, rgba(0, 0, 0, 0.447));
  --twirl-tclc-line: var(--twirl-border, rgba(0, 0, 0, 0.06));
  --twirl-tclc-wash: rgba(0, 0, 0, 0.03);
  --twirl-tclc-code: #fafafa;
  --twirl-tclc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-tclc-red: #f04438;
  --twirl-tclc-red-bg: color-mix(in srgb, #f04438 5%, transparent);
  --twirl-tclc-red-line: color-mix(in srgb, #f04438 14%, transparent);
  --twirl-tclc-key: rgba(0, 0, 0, 0.88);
  --twirl-tclc-str: #0b8576;
  --twirl-tclc-num: #b25e00;
  --twirl-tclc-lit: #8a35d6;
  --twirl-tclc-shine: rgba(255, 255, 255, 0.82);
  --twirl-tclc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-tclc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --twirl-tclc-mono: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
  box-sizing: border-box; container-type: inline-size; width: 100%; max-width: 520px; min-width: 0; color: var(--twirl-tclc-ink);
  font-family: inherit;
  font-size: 13px; line-height: 20px; text-align: left; -webkit-font-smoothing: antialiased;
}
.twirl-tclc *, .twirl-tclc-group * { box-sizing: border-box; }
.twirl-tclc { position: relative; border-radius: calc(var(--twirl-radius, 7px) + 4px); background: var(--twirl-tclc-card); box-shadow: var(--twirl-tclc-shadow); }
.twirl-tclc-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.twirl-tclc__head { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0 14px; border-radius: calc(var(--twirl-radius, 7px) + 4px); cursor: pointer; transition: background-color 160ms ease; }
.twirl-tclc[data-open] .twirl-tclc__head { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
:is(.twirl-tclc__head, .twirl-tclc-group__head, .twirl-tclc__copy, .twirl-tclc__more, .twirl-tclc__retry):focus-visible { outline: 2px solid var(--twirl-tclc-accent); outline-offset: 2px; }
@media (hover: hover) {
  .twirl-tclc__head:hover { background: var(--twirl-tclc-wash); }
  .twirl-tclc__head:hover .twirl-tclc__chevron { stroke: var(--twirl-tclc-ink); }
  .twirl-tclc-group__head:hover { background: var(--twirl-tclc-wash); }
  .twirl-tclc__copy:hover, .twirl-tclc__retry:hover { color: var(--twirl-tclc-ink); }
  .twirl-tclc__more:hover { color: var(--twirl-tclc-ink); }
}
.twirl-tclc__icon { display: grid; place-items: center; flex: none; width: 16px; height: 16px; color: var(--twirl-tclc-icon); }
.twirl-tclc__icon > svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.twirl-tclc__main { display: flex; align-items: baseline; gap: 8px; flex: 1; min-width: 0; }
.twirl-tclc__name { flex: 0 1 auto; max-width: 55%; overflow: hidden; color: var(--twirl-tclc-strong); font-family: var(--twirl-tclc-mono); font-size: 12px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.twirl-tclc__summary { flex: 1 1 0; min-width: 0; overflow: hidden; color: var(--twirl-tclc-text); text-overflow: ellipsis; white-space: nowrap; }
.twirl-tclc__status { display: inline-flex; align-items: center; gap: 6px; flex: none; color: var(--twirl-tclc-muted); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; white-space: nowrap; animation: twirl-tclc-in 360ms var(--twirl-tclc-ease) backwards; }
.twirl-tclc[data-status="error"] .twirl-tclc__status { color: var(--twirl-tclc-red); font-weight: 500; }
.twirl-tclc__status > svg { width: 14px; height: 14px; flex: none; fill: none; stroke-linecap: round; stroke-linejoin: round; }
.twirl-tclc__spinner circle { stroke: var(--twirl-tclc-line); stroke-width: 1.6; }
.twirl-tclc__spinner path { stroke: var(--twirl-tclc-accent); stroke-width: 1.6; }
.twirl-tclc__spinner { animation: twirl-tclc-spin 800ms linear infinite; }
.twirl-tclc__ok { animation: twirl-tclc-pop 460ms cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.twirl-tclc__ok circle { fill: var(--twirl-tclc-accent); }
.twirl-tclc__ok path { stroke: #fff; stroke-width: 1.5; stroke-dasharray: 1; stroke-dashoffset: 1; animation: twirl-tclc-draw 360ms var(--twirl-tclc-ease) 160ms forwards; }
.twirl-tclc__err circle { fill: var(--twirl-tclc-red); }
.twirl-tclc__err path { stroke: #fff; stroke-width: 1.6; stroke-linecap: round; }
.twirl-tclc__chevron { flex: none; width: 12px; height: 12px; fill: none; stroke: var(--twirl-tclc-icon); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; transition: transform 360ms var(--twirl-tclc-ease), stroke 160ms ease; }
.twirl-tclc[data-open] > .twirl-tclc__head .twirl-tclc__chevron, .twirl-tclc-group[data-open] > .twirl-tclc-group__head .twirl-tclc__chevron { transform: rotate(180deg); }
.twirl-tclc__body { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 380ms var(--twirl-tclc-ease), opacity 240ms ease; }
.twirl-tclc[data-open] > .twirl-tclc__body, .twirl-tclc-group[data-open] > .twirl-tclc__body { grid-template-rows: 1fr; opacity: 1; }
.twirl-tclc__clip { min-height: 0; overflow: hidden; }
.twirl-tclc__sections { display: grid; gap: 14px; padding: 12px 14px 14px; border-top: 0.5px solid var(--twirl-tclc-line); }
.twirl-tclc__section { display: grid; gap: 6px; min-width: 0; }
.twirl-tclc__section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; }
.twirl-tclc__label { color: var(--twirl-tclc-muted); font-size: 10px; line-height: 16px; font-weight: 500; letter-spacing: 0.5px; text-transform: uppercase; }
.twirl-tclc__pending { margin: 0; color: var(--twirl-tclc-muted); font-size: 12px; line-height: 16px; }
.twirl-tclc__copy { all: unset; position: relative; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; background: var(--twirl-tclc-card); box-shadow: var(--twirl-tclc-shadow); color: var(--twirl-tclc-icon); cursor: pointer; transition: color 160ms ease; }
.twirl-tclc__copy svg { position: absolute; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; transition: opacity 200ms ease, transform 320ms var(--twirl-tclc-ease), filter 200ms ease; }
.twirl-tclc__copy-icon rect { fill: currentColor; stroke: none; }
.twirl-tclc__copy-done { opacity: 0; transform: scale(0.6); filter: blur(2px); stroke-width: 1.7; }
.twirl-tclc__copy[data-copied] { color: var(--twirl-tclc-accent); }
.twirl-tclc__copy[data-copied] .twirl-tclc__copy-icon { opacity: 0; transform: scale(0.6); filter: blur(2px); }
.twirl-tclc__copy[data-copied] .twirl-tclc__copy-done { opacity: 1; transform: none; filter: none; }
.twirl-tclc__code { position: relative; margin: 0; padding: 10px 12px; overflow: hidden; border-radius: 8px; background: var(--twirl-tclc-code); box-shadow: inset 0 0 0 0.5px var(--twirl-tclc-line); color: var(--twirl-tclc-muted); font-family: var(--twirl-tclc-mono); font-size: 12px; line-height: 20px; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; transition: max-height 420ms var(--twirl-tclc-ease); }
.twirl-tclc__code code { display: block; font: inherit; }
.twirl-tclc__code::after { content: ""; position: absolute; left: 0.5px; right: 0.5px; bottom: 0.5px; height: 56px; border-radius: 0 0 7.5px 7.5px; background: linear-gradient(to bottom, transparent, var(--twirl-tclc-code)); opacity: 0; transition: opacity 240ms ease; pointer-events: none; }
.twirl-tclc__code[data-capped]::after { opacity: 1; }
.twirl-tclc__code[data-scroll] { overflow-y: auto; overscroll-behavior: contain; }
.twirl-tclc__t-key { color: var(--twirl-tclc-key); }
.twirl-tclc__t-str { color: var(--twirl-tclc-str); }
.twirl-tclc__t-num { color: var(--twirl-tclc-num); }
.twirl-tclc__t-lit { color: var(--twirl-tclc-lit); }
.twirl-tclc__more { all: unset; justify-self: start; padding: 2px 4px; margin-left: -4px; border-radius: 6px; color: var(--twirl-tclc-text); font-size: 12px; line-height: 16px; font-weight: 500; cursor: pointer; transition: color 160ms ease; }
.twirl-tclc__error { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 8px 8px 12px; border-radius: 8px; background: var(--twirl-tclc-red-bg); box-shadow: inset 0 0 0 0.5px var(--twirl-tclc-red-line); }
.twirl-tclc__error > .twirl-tclc__err { flex: none; align-self: flex-start; width: 16px; height: 16px; margin-top: 6px; }
.twirl-tclc__error-text { flex: 1; min-width: 0; max-height: 200px; margin: 0; overflow-y: auto; white-space: pre-line; color: var(--twirl-tclc-red); overflow-wrap: anywhere; }
.twirl-tclc__retry { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; flex: none; height: 28px; padding: 0 10px 0 6px; border-radius: 6px; background: var(--twirl-tclc-card); box-shadow: var(--twirl-tclc-shadow); color: var(--twirl-tclc-strong); font-weight: 500; cursor: pointer; }
.twirl-tclc__retry svg { width: 16px; height: 16px; fill: none; stroke: var(--twirl-tclc-icon); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.twirl-tclc__retry:active svg { transform: rotate(-60deg); transition: transform 200ms var(--twirl-tclc-ease); }
.twirl-tclc-group { display: grid; }
.twirl-tclc-group__head { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; justify-self: start; max-width: 100%; min-height: 32px; margin-left: -6px; padding: 4px 10px 4px 6px; border-radius: 8px; color: var(--twirl-tclc-ink); cursor: pointer; transition: background-color 160ms ease; }
.twirl-tclc-group__stack { display: flex; flex: none; padding: 0.5px; }
.twirl-tclc-group__stack .twirl-tclc__icon { width: 22px; height: 22px; border-radius: 6px; background: var(--twirl-tclc-card); box-shadow: var(--twirl-tclc-shadow); animation: twirl-tclc-pop 420ms var(--twirl-tclc-ease) both; }
.twirl-tclc-group__stack .twirl-tclc__icon + .twirl-tclc__icon { margin-left: -4px; }
.twirl-tclc-group__stack .twirl-tclc__icon > svg { width: 12px; height: 12px; }
.twirl-tclc-group__title { display: flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap; animation: twirl-tclc-in 360ms var(--twirl-tclc-ease) backwards; }
.twirl-tclc-group__label { position: relative; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
.twirl-tclc-group__label.twirl-tclc__shine { color: var(--twirl-tclc-muted); }
.twirl-tclc-group__failed { flex: none; color: var(--twirl-tclc-red); }
.twirl-tclc-group__time { flex: none; color: var(--twirl-tclc-faint); font-variant-numeric: tabular-nums; }
.twirl-tclc-group__list { display: grid; gap: 8px; padding: 6px 0 2px; }
.twirl-tclc__shine::after { content: attr(data-text); content: attr(data-text) / ""; position: absolute; inset: 0; white-space: nowrap; color: transparent; background: linear-gradient(90deg, transparent 38%, var(--twirl-tclc-shine) 50%, transparent 62%) 100% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; animation: twirl-tclc-sweep 1.8s linear infinite; pointer-events: none; }
@keyframes twirl-tclc-in { from { opacity: 0; transform: translateY(3px); filter: blur(2px); } }
@keyframes twirl-tclc-pop { from { opacity: 0; transform: scale(0.6); } }
@keyframes twirl-tclc-spin { to { transform: rotate(360deg); } }
@keyframes twirl-tclc-draw { to { stroke-dashoffset: 0; } }
@keyframes twirl-tclc-sweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@container (max-width: 360px) { .twirl-tclc__head { gap: 8px; padding: 0 12px; } .twirl-tclc__sections { padding: 12px; } }
@media (pointer: coarse) { .twirl-tclc__head { min-height: 52px; } }
@media (prefers-reduced-motion: reduce) {
  .twirl-tclc *, .twirl-tclc-group *, .twirl-tclc *::after, .twirl-tclc-group *::after { animation-duration: 1ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
  .twirl-tclc__ok path { stroke-dashoffset: 0; }
}
:where(.dark, [data-theme="dark"]) :is(.twirl-tclc, .twirl-tclc-group) {
  --twirl-tclc-card: var(--twirl-card, #1c1c1e);
  --twirl-tclc-strong: var(--twirl-fg, #ffffff);
  --twirl-tclc-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-tclc-text: var(--twirl-muted, rgba(255, 255, 255, 0.62));
  --twirl-tclc-muted: var(--twirl-muted, rgba(255, 255, 255, 0.46));
  --twirl-tclc-faint: rgba(255, 255, 255, 0.3);
  --twirl-tclc-icon: var(--twirl-muted, rgba(255, 255, 255, 0.5));
  --twirl-tclc-line: var(--twirl-border, rgba(255, 255, 255, 0.08));
  --twirl-tclc-wash: rgba(255, 255, 255, 0.04);
  --twirl-tclc-code: #212123;
  --twirl-tclc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-tclc-red: #ff8a7a;
  --twirl-tclc-key: rgba(255, 255, 255, 0.9);
  --twirl-tclc-str: #4fc3b4;
  --twirl-tclc-num: #f2a15c;
  --twirl-tclc-lit: #cfaff5;
  --twirl-tclc-shine: #ffffff;
  --twirl-tclc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
`;
