import type { Control, Entry } from "../../registry/meta";

type Props = Record<string, unknown>;

/** Untouched colors are left out, so the component uses its own default and follows the theme. */
export function passed(e: Entry, props: Props): Props {
  return Object.fromEntries(Object.entries(props).filter(([k, v]) => !e.controls.some((c) => c.key === k && c.type === "color" && c.default === v)));
}

function read(c: Control, raw: unknown): unknown {
  const s = String(raw ?? "");
  switch (c.type) {
    case "range": { const n = Number(s); return s && Number.isFinite(n) ? Math.min(c.max, Math.max(c.min, n)) : c.default; }
    case "boolean": return s === "true";
    case "select": return c.options.includes(s) ? s : c.default;
    case "color": return /^#[0-9a-f]{6}$/i.test(s) ? s : c.default;
    case "text": return s.slice(0, 200);
  }
}
/** Settings from outside, such as a shared link. Unknown or out-of-range values fall back to the default. */
export function clean(e: Entry, given: Props): Props {
  return Object.fromEntries(e.controls.map((c) => [c.key, c.key in given ? read(c, given[c.key]) : c.default]));
}
export const fromUrl = (e: Entry) => clean(e, Object.fromEntries(new URLSearchParams(location.search)));

/** Only what differs from the defaults, as a query string. */
export function toQuery(e: Entry, props: Props) {
  return new URLSearchParams(e.controls.filter((c) => props[c.key] !== c.default).map((c) => [c.key, String(props[c.key])])).toString();
}

const COLORS = ["#ff5a1f", "#2440ff", "#1f7a52", "#ff4f9a", "#c8f52a", "#8b5cf6"];
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
/** Random settings that stay away from the extremes, where most components stop looking good. */
export function shuffle(e: Entry): Props {
  return Object.fromEntries(e.controls.map((c) => {
    if (c.type === "select") return [c.key, any(c.options)];
    if (c.type === "color") return [c.key, any(COLORS)];
    if (c.type !== "range") return [c.key, c.default];
    const span = (c.max - c.min) * 0.3, lo = Math.max(c.min, c.default - span), hi = Math.min(c.max, c.default + span);
    return [c.key, Number(Math.min(c.max, c.min + Math.round((lo + Math.random() * (hi - lo) - c.min) / c.step) * c.step).toFixed(3))];
  }));
}
