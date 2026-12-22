"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

/*
 * Segmented Control – switch between two to six options, in a single self-contained file.
 * "buttons": separate chips, the active one filled; "tray": a track with a raised pill; "underline": text tabs.
 * The indicator slides to the picked option – its leading edge runs a touch ahead. Arrow keys, Home and End
 * select; press the pill and drag it across the options. Too wide for its container: it scrolls with soft edges.
 * The styles are injected below, so no extra files are needed.
 */

export type SegmentOption<T extends string = string> = {
  value: T;
  label?: ReactNode;
  icon?: ReactNode;
  /** A small gray number after the label, e.g. unread items */
  count?: number | string;
  /** A small tinted tag after the label, e.g. "Save 20%" */
  badge?: ReactNode;
  disabled?: boolean;
  /** Accessible name – needed when the option only shows an icon */
  ariaLabel?: string;
  /** With kind="tabs": the id of the panel this tab shows */
  controls?: string;
};

export type SegmentedControlProps<T extends string = string> = {
  options?: SegmentOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  size?: "sm" | "md" | "lg";
  variant?: "buttons" | "tray" | "underline";
  /** Fill the container with equal segments */
  fullWidth?: boolean;
  /** "radio" (a radiogroup) or "tabs" (a tablist that switches panels) */
  kind?: "radio" | "tabs";
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
};

const DEMO = [
  { value: "chat", label: "Chat" },
  { value: "agents", label: "Agents", count: 3 },
  { value: "files", label: "Files" },
  { value: "billing", label: "Billing", badge: "Save 20%" },
] as SegmentOption<string>[];

export function SegmentedControl<T extends string = string>({
  options: rawOptions = DEMO as SegmentOption<T>[],
  value,
  defaultValue,
  onChange,
  size: sizeProp = "md",
  variant: variantProp = "buttons",
  fullWidth = false,
  kind = "radio",
  disabled = false,
  "aria-label": ariaLabel = "View",
  "aria-labelledby": ariaLabelledby,
  className,
}: SegmentedControlProps<T>) {
  const options = useMemo(() => {
    const seen = new Set<string>();
    return (Array.isArray(rawOptions) ? rawOptions : []).filter((o): o is SegmentOption<T> => {
      if (!o || o.value == null || seen.has(String(o.value))) return false;
      seen.add(String(o.value));
      return true;
    });
  }, [rawOptions]);
  const size = sizeProp === "sm" || sizeProp === "lg" ? sizeProp : "md";
  const variant = variantProp === "tray" || variantProp === "underline" ? variantProp : "buttons";
  const [inner, setInner] = useState<T | undefined>(() => defaultValue ?? options.find((o) => !o.disabled)?.value);
  const current = value !== undefined ? value : inner;

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const latest = useRef(current);
  latest.current = current;
  const gliding = useRef(false);
  const glideTimer = useRef(0);
  const placed = useRef<T | undefined>(undefined);
  const press = useRef<{ id: number; touch: boolean; drag: boolean; x: number; moved: boolean } | null>(null);

  const buttons = () => Array.from(track.current?.querySelectorAll<HTMLElement>(":scope > .twirl-segc__opt") ?? []);
  const activeIndex = options.findIndex((o) => o.value === current);
  const tabbable = activeIndex >= 0 ? activeIndex : options.findIndex((o) => !o.disabled);

  const select = (v: T) => {
    const opt = options.find((o) => o.value === v);
    if (!opt || opt.disabled || disabled || v === latest.current) return;
    latest.current = v;
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  /** Buttons get the width of their content, so a changed label makes them glide to the new size */
  const measure = () => {
    const els = buttons();
    if (!els.length || !track.current) return;
    const cs = getComputedStyle(els[0]);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const widths = els.map((b) => (b.firstElementChild as HTMLElement).offsetWidth + pad);
    if (fullWidth) {
      track.current.style.setProperty("--twirl-segc-min", `${Math.max(...widths)}px`);
      els.forEach((b) => (b.style.width = ""));
    } else els.forEach((b, i) => (b.style.width = `${widths[i]}px`));
  };

  /** Moves the pill under the active option. Without `animate` it follows at once – unless a glide still runs */
  const place = (animate: boolean) => {
    const t = track.current;
    const p = pill.current;
    if (!t || !p) return;
    const btn = t.querySelector<HTMLElement>(":scope > .twirl-segc__opt[data-active]");
    if (!btn || !btn.offsetWidth) {
      p.style.opacity = "0";
      return;
    }
    let x = btn.offsetLeft;
    let w = btn.offsetWidth;
    if (variant === "underline") {
      const content = btn.firstElementChild as HTMLElement;
      x += content.offsetLeft;
      w = content.offsetWidth;
    }
    const instant = !p.dataset.ready || (!animate && !gliding.current);
    const prev = parseFloat(p.style.left) || 0;
    if (!instant && x !== prev) p.dataset.dir = x > prev ? "right" : "left";
    if (instant) p.style.transition = "none";
    p.style.opacity = "1";
    p.style.left = `${x}px`;
    p.style.right = `${t.clientWidth - x - w}px`;
    if (instant) {
      p.dataset.ready = "1";
      void p.offsetWidth;
      p.style.transition = "";
    }
  };

  const fades = () => {
    const s = scroller.current;
    if (!s) return;
    const max = s.scrollWidth - s.clientWidth;
    root.current?.toggleAttribute("data-overflow", max > 1);
    s.style.setProperty("--twirl-segc-fade-l", s.scrollLeft > 1 ? "24px" : "0px");
    s.style.setProperty("--twirl-segc-fade-r", s.scrollLeft < max - 1 ? "24px" : "0px");
  };

  const reveal = (smooth: boolean) => {
    const s = scroller.current;
    const t = track.current;
    const btn = t?.querySelector<HTMLElement>(":scope > .twirl-segc__opt[data-active]");
    if (!s || !t || !btn || s.scrollWidth <= s.clientWidth + 1) return;
    const left = t.offsetLeft + btn.offsetLeft - (s.clientWidth - btn.offsetWidth) / 2;
    s.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
  };

  useLayoutEffect(() => {
    const t = track.current;
    const s = scroller.current;
    if (!t || !s) return;
    const sync = () => {
      measure();
      place(false);
      fades();
    };
    sync();
    const ready = requestAnimationFrame(() => root.current?.setAttribute("data-ready", ""));
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    });
    ro.observe(s);
    ro.observe(t);
    t.querySelectorAll(".twirl-segc__opt, .twirl-segc__content").forEach((el) => ro.observe(el));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(ready);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.length, fullWidth, variant, size]);

  useLayoutEffect(() => {
    if (placed.current === current) return;
    const first = placed.current === undefined;
    placed.current = current;
    if (!first) {
      gliding.current = true;
      clearTimeout(glideTimer.current);
      glideTimer.current = window.setTimeout(() => (gliding.current = false), 240);
    }
    place(!first);
    reveal(!first);
    const t = track.current;
    if (!first && t && t.contains(document.activeElement)) buttons()[activeIndex]?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  useEffect(() => () => clearTimeout(glideTimer.current), []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const enabled = options.filter((o) => !o.disabled);
    if (!enabled.length || disabled) return;
    const prevKeys = kind === "radio" ? ["ArrowLeft", "ArrowUp"] : ["ArrowLeft"];
    const nextKeys = kind === "radio" ? ["ArrowRight", "ArrowDown"] : ["ArrowRight"];
    const at = enabled.findIndex((o) => o.value === latest.current);
    let target: SegmentOption<T> | undefined;
    if (prevKeys.includes(e.key)) target = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (nextKeys.includes(e.key)) target = enabled[(at + 1) % enabled.length];
    else if (e.key === "Home") target = enabled[0];
    else if (e.key === "End") target = enabled[enabled.length - 1];
    if (!target) return;
    e.preventDefault();
    select(target.value);
    buttons()[options.indexOf(target)]?.focus();
  };

  const optionAt = (clientX: number) => {
    let best = -1;
    let dist = Infinity;
    buttons().forEach((b, i) => {
      const r = b.getBoundingClientRect();
      const d = clientX < r.left ? r.left - clientX : clientX > r.right ? clientX - r.right : 0;
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return options[best];
  };

  const endPress = () => {
    press.current = null;
    root.current?.removeAttribute("data-pressed");
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    const opt = optionAt(e.clientX);
    if (!opt || opt.disabled) return;
    const touch = e.pointerType === "touch";
    // Touch: picks on lift (so swiping to scroll doesn't pick), but the pill itself can be dragged right away
    const drag = !touch || opt.value === latest.current;
    press.current = { id: e.pointerId, touch, drag, x: e.clientX, moved: false };
    if (drag) root.current?.setAttribute("data-pressed", "");
    if (!touch) {
      select(opt.value);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety */
      }
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.abs(e.clientX - p.x) < (p.touch ? 8 : 3)) return;
    p.moved = true;
    if (!p.drag) return;
    const opt = optionAt(e.clientX);
    if (opt && !opt.disabled) select(opt.value);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (p.touch && !p.moved) {
      const opt = optionAt(e.clientX);
      if (opt) select(opt.value);
    }
    endPress();
  };

  const isTabs = kind === "tabs";

  return (
    <div ref={root} className={["twirl-segc", className].filter(Boolean).join(" ")} data-size={size} data-variant={variant} data-full={fullWidth || undefined} data-disabled={disabled || undefined}>
      <style href="twirl-segmented-control" precedence="default">
        {css}
      </style>
      <div ref={scroller} className="twirl-segc__scroller" onScroll={fades}>
        <div
          ref={track}
          className="twirl-segc__track"
          role={isTabs ? "tablist" : "radiogroup"}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-disabled={disabled || undefined}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={endPress}
          onLostPointerCapture={endPress}
        >
          <span ref={pill} className="twirl-segc__pill" aria-hidden="true" />
          {options.map((o, i) => {
            const active = i === activeIndex;
            const label = o.label ?? (o.icon ? null : String(o.value));
            const count = typeof o.count === "number" ? (Number.isFinite(o.count) ? o.count.toLocaleString("en-US") : null) : o.count;
            return (
              <button
                key={String(o.value)}
                type="button"
                className="twirl-segc__opt"
                role={isTabs ? "tab" : "radio"}
                aria-checked={isTabs ? undefined : active}
                aria-selected={isTabs ? active : undefined}
                aria-controls={isTabs ? o.controls : undefined}
                aria-label={o.ariaLabel}
                data-active={active || undefined}
                disabled={o.disabled || disabled}
                tabIndex={i === tabbable ? 0 : -1}
                onClick={() => select(o.value)}
              >
                <span className="twirl-segc__content">
                  {o.icon && <span className="twirl-segc__icon">{o.icon}</span>}
                  {/* One weight for both states – only the color changes, so nothing shifts */}
                  {label != null && <span className="twirl-segc__label" dir="auto">{label}</span>}
                  {count != null && count !== "" && <span key={String(count)} className="twirl-segc__count">{count}</span>}
                  {o.badge != null && <span className="twirl-segc__badge">{o.badge}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const css = /* css */ `
@property --twirl-segc-min { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --twirl-segc-fade-l { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --twirl-segc-fade-r { syntax: "<length>"; inherits: false; initial-value: 0px; }
.twirl-segc {
  --twirl-segc-ink: var(--twirl-fg, rgba(0, 0, 0, 0.88));
  --twirl-segc-text: var(--twirl-muted, rgba(0, 0, 0, 0.61));
  --twirl-segc-line: var(--twirl-border, rgba(0, 0, 0, 0.06));
  --twirl-segc-wash: rgba(0, 0, 0, 0.03);
  --twirl-segc-fill: rgba(0, 0, 0, 0.06);
  --twirl-segc-track: rgba(0, 0, 0, 0.04);
  --twirl-segc-card: var(--twirl-card, #ffffff);
  --twirl-segc-card-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --twirl-segc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-segc-accent-soft: color-mix(in srgb, var(--twirl-accent, #ff5a1f) 10%, transparent);
  --twirl-segc-ease: cubic-bezier(0.25, 0.9, 0.3, 1);
  --twirl-segc-h: 28px; --twirl-segc-px: 10px; --twirl-segc-fs: 13px; --twirl-segc-lh: 20px; --twirl-segc-icon: 16px; --twirl-segc-gap: 8px; --twirl-segc-pad: 2px; --twirl-segc-ring: 4px;
  box-sizing: border-box; display: inline-flex; max-width: 100%; min-width: 0; vertical-align: middle;
  border-radius: calc(var(--twirl-radius, 7px) + 1px);
  font-family: inherit;
  font-size: var(--twirl-segc-fs); font-weight: 500; line-height: var(--twirl-segc-lh); color: var(--twirl-segc-text); -webkit-font-smoothing: antialiased;
}
.twirl-segc[data-size="sm"] { --twirl-segc-h: 24px; --twirl-segc-px: 8px; --twirl-segc-fs: 12px; --twirl-segc-lh: 16px; --twirl-segc-icon: 14px; --twirl-segc-gap: 6px; }
.twirl-segc[data-size="lg"] { --twirl-segc-h: 32px; --twirl-segc-px: 12px; }
.twirl-segc[data-full] { display: flex; width: 100%; }
.twirl-segc[data-disabled] { opacity: 0.5; pointer-events: none; }
.twirl-segc *, .twirl-segc *::before, .twirl-segc *::after { box-sizing: border-box; }
:where(.twirl-segc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.twirl-segc) svg { display: block; flex: none; }
.twirl-segc__scroller {
  position: relative; flex: 1; min-width: 0; overflow-x: auto; overflow-y: hidden; padding: var(--twirl-segc-pad); border-radius: inherit; overscroll-behavior-x: contain; scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--twirl-segc-fade-l), #000 calc(100% - var(--twirl-segc-fade-r)), transparent);
  mask-image: linear-gradient(to right, transparent, #000 var(--twirl-segc-fade-l), #000 calc(100% - var(--twirl-segc-fade-r)), transparent);
  transition: --twirl-segc-fade-l 160ms ease, --twirl-segc-fade-r 160ms ease;
}
.twirl-segc__scroller::-webkit-scrollbar { display: none; }
.twirl-segc__track { position: relative; display: flex; width: max-content; min-width: 100%; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
.twirl-segc[data-overflow] .twirl-segc__track { touch-action: pan-x pan-y; }
.twirl-segc[data-full] .twirl-segc__track { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(var(--twirl-segc-min), 1fr); }
.twirl-segc[data-ready] .twirl-segc__track { transition: --twirl-segc-min 200ms var(--twirl-segc-ease); }
.twirl-segc__opt { position: relative; z-index: 1; display: flex; flex: none; align-items: center; justify-content: center; height: var(--twirl-segc-h); padding: 0 var(--twirl-segc-px); overflow: clip; border-radius: calc(var(--twirl-radius, 7px) - 1px); white-space: nowrap; transition: color 90ms ease, background-color 90ms ease; }
.twirl-segc[data-ready]:not([data-full]) .twirl-segc__opt { transition: color 90ms ease, background-color 90ms ease, width 200ms var(--twirl-segc-ease); }
.twirl-segc__opt[data-active] { color: var(--twirl-segc-ink); }
.twirl-segc__opt:disabled { opacity: 0.4; cursor: not-allowed; }
.twirl-segc__opt:focus-visible { outline: 2px solid var(--twirl-segc-accent); outline-offset: -2px; }
@media (hover: hover) { .twirl-segc__opt:not([data-active]):not(:disabled):hover { background-color: var(--twirl-segc-wash); } }
.twirl-segc__content { display: inline-flex; flex: none; align-items: center; gap: 6px; }
.twirl-segc__icon { display: grid; place-items: center; width: var(--twirl-segc-icon); height: var(--twirl-segc-icon); overflow: hidden; }
.twirl-segc__icon svg, .twirl-segc__icon img { width: 100%; height: 100%; }
.twirl-segc__label { display: block; }
.twirl-segc__count { display: inline-grid; place-items: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 5px; background: var(--twirl-segc-fill); font-size: 11px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--twirl-segc-text); animation: twirl-segc-in 200ms var(--twirl-segc-ease) both; }
.twirl-segc__opt[data-active] .twirl-segc__count { background: var(--twirl-segc-card); box-shadow: 0 0 0 0.5px var(--twirl-segc-line); color: var(--twirl-segc-ink); }
.twirl-segc__badge { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 5px; background: var(--twirl-segc-accent-soft); font-size: 11px; line-height: 16px; color: var(--twirl-segc-accent); }
.twirl-segc__pill { position: absolute; top: 0; bottom: 0; left: 0; right: 100%; z-index: 0; border-radius: calc(var(--twirl-radius, 7px) - 1px); background: var(--twirl-segc-fill); opacity: 0; pointer-events: none; transition: left 200ms var(--twirl-segc-ease), right 200ms var(--twirl-segc-ease), scale 120ms var(--twirl-segc-ease), opacity 120ms ease; }
.twirl-segc__pill[data-dir="right"] { transition-duration: 220ms, 160ms, 120ms, 120ms; }
.twirl-segc__pill[data-dir="left"] { transition-duration: 160ms, 220ms, 120ms, 120ms; }
.twirl-segc[data-pressed]:not([data-variant="underline"]) .twirl-segc__pill { scale: 0.97; }
.twirl-segc[data-variant="buttons"] { --twirl-segc-pad: var(--twirl-segc-ring); margin: calc(var(--twirl-segc-ring) * -1); max-width: calc(100% + var(--twirl-segc-ring) * 2); }
.twirl-segc[data-variant="buttons"][data-full] { width: calc(100% + var(--twirl-segc-ring) * 2); }
.twirl-segc[data-variant="buttons"] .twirl-segc__track { gap: var(--twirl-segc-gap); }
.twirl-segc[data-variant="buttons"] .twirl-segc__opt { box-shadow: inset 0 0 0 0.5px var(--twirl-segc-line); }
.twirl-segc[data-variant="buttons"] .twirl-segc__opt:focus-visible { outline-offset: 2px; }
.twirl-segc[data-variant="tray"] { background: var(--twirl-segc-track); }
.twirl-segc[data-variant="tray"] .twirl-segc__opt { height: calc(var(--twirl-segc-h) - var(--twirl-segc-pad) * 2); }
.twirl-segc[data-variant="tray"] .twirl-segc__pill { background: var(--twirl-segc-card); box-shadow: var(--twirl-segc-card-shadow); }
.twirl-segc[data-variant="underline"] { --twirl-segc-px: 2px; --twirl-segc-gap: 20px; border-radius: 0; box-shadow: inset 0 -0.5px 0 var(--twirl-segc-line); }
.twirl-segc[data-variant="underline"] .twirl-segc__scroller { padding: 0; }
.twirl-segc[data-variant="underline"]:not([data-full]) .twirl-segc__track { gap: var(--twirl-segc-gap); }
.twirl-segc[data-variant="underline"][data-full] { --twirl-segc-px: 10px; }
.twirl-segc[data-variant="underline"] .twirl-segc__opt { height: calc(var(--twirl-segc-h) + 6px); }
.twirl-segc[data-variant="underline"] .twirl-segc__pill { top: auto; height: 1.5px; border-radius: 1.5px 1.5px 0 0; background: var(--twirl-segc-accent); }
@media (hover: hover) { .twirl-segc[data-variant="underline"] .twirl-segc__opt:not([data-active]):not(:disabled):hover { background-color: transparent; color: var(--twirl-segc-ink); } }
@keyframes twirl-segc-in { from { opacity: 0; transform: translateY(2px); filter: blur(2px); } }
@media (hover: none) and (pointer: coarse) { .twirl-segc[data-size] { --twirl-segc-h: 40px; } }
@media (prefers-reduced-motion: reduce) { .twirl-segc *, .twirl-segc *::before, .twirl-segc *::after { animation: none !important; transition: none !important; } }
:where(.dark, [data-theme="dark"]) .twirl-segc {
  --twirl-segc-ink: var(--twirl-fg, rgba(255, 255, 255, 0.9));
  --twirl-segc-text: var(--twirl-muted, rgba(255, 255, 255, 0.62));
  --twirl-segc-line: var(--twirl-border, rgba(255, 255, 255, 0.08));
  --twirl-segc-wash: rgba(255, 255, 255, 0.04);
  --twirl-segc-fill: rgba(255, 255, 255, 0.08);
  --twirl-segc-track: rgba(255, 255, 255, 0.05);
  --twirl-segc-card: var(--twirl-card, #2c2c2f);
  --twirl-segc-card-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4);
  --twirl-segc-accent: var(--twirl-accent, #ff5a1f);
  --twirl-segc-accent-soft: color-mix(in srgb, var(--twirl-accent, #ff5a1f) 14%, transparent);
}
`;
