// The theme a visitor builds. It restyles the whole site and exports as CSS.
export type Theme = { paper: string; ink: string; accent: string; accent2: string; accent3: string; radius: number };

export const presets: { name: string; theme: Theme }[] = [
  { name: "Signal", theme: { paper: "#f6f6f6", ink: "#1a1a1a", accent: "#ff5a1f", accent2: "#2440ff", accent3: "#1f7a52", radius: 16 } },
  { name: "Riso", theme: { paper: "#fff4ea", ink: "#24134a", accent: "#ff6fae", accent2: "#3b5bff", accent3: "#007f61", radius: 24 } },
  { name: "Acid", theme: { paper: "#f3f5ec", ink: "#14160f", accent: "#c8f52a", accent2: "#6a3dff", accent3: "#0b7f63", radius: 4 } },
  { name: "Cobalt", theme: { paper: "#f1f4fc", ink: "#0c1433", accent: "#6d9bff", accent2: "#d9480f", accent3: "#0b7a75", radius: 10 } },
  { name: "Clay", theme: { paper: "#f5ece4", ink: "#33201a", accent: "#ee8a66", accent2: "#35608f", accent3: "#56743a", radius: 28 } },
  { name: "Moss", theme: { paper: "#edf1e6", ink: "#17271c", accent: "#f2b632", accent2: "#2f6b46", accent3: "#8a4b2a", radius: 20 } },
  { name: "Neon", theme: { paper: "#f5f3ff", ink: "#150b2e", accent: "#2ee6a8", accent2: "#c81dde", accent3: "#4338ca", radius: 14 } },
  { name: "Newsprint", theme: { paper: "#ffffff", ink: "#000000", accent: "#ff4b3e", accent2: "#000000", accent3: "#4d4d4d", radius: 0 } },
];
const base = presets[0].theme;
const KEY = "twirl-theme", COLORS = ["paper", "ink", "accent", "accent2", "accent3"] as const;

/** Accepts only well-formed values, because themes arrive from links and storage. */
export function parse(raw: string | null): Theme | null {
  const p = raw?.split("-") ?? [];
  if (p.length !== 6 || !p.slice(0, 5).every((c) => /^[0-9a-f]{6}$/i.test(c)) || !/^\d{1,2}$/.test(p[5])) return null;
  return { ...(Object.fromEntries(COLORS.map((k, i) => [k, `#${p[i].toLowerCase()}`])) as Omit<Theme, "radius">), radius: Math.min(40, Number(p[5])) };
}
export const encode = (t: Theme) => [...COLORS.map((k) => t[k].slice(1)), t.radius].join("-");

export function themeCss(t: Theme, root = ":root", dark = '.dark, [data-theme="dark"]') {
  return `${root} {
  --twirl-bg: ${t.paper};
  --twirl-surface: color-mix(in oklab, ${t.paper} 94%, ${t.ink});
  --twirl-fg: ${t.ink};
  --twirl-muted: color-mix(in oklab, ${t.ink} 68%, ${t.paper});
  --twirl-border: color-mix(in oklab, ${t.ink} 14%, transparent);
  --twirl-ink: ${t.ink};
  --twirl-paper: ${t.paper};
  --twirl-accent: ${t.accent};
  --twirl-accent-2: ${t.accent2};
  --twirl-accent-3: ${t.accent3};
  --twirl-radius: ${t.radius}px;
}
${dark} {
  --twirl-bg: color-mix(in oklab, ${t.ink} 55%, black);
  --twirl-surface: color-mix(in oklab, ${t.ink} 92%, ${t.paper});
  --twirl-fg: ${t.paper};
  --twirl-muted: color-mix(in oklab, ${t.paper} 62%, ${t.ink});
  --twirl-border: color-mix(in oklab, ${t.paper} 16%, transparent);
}`;
}

export function loadTheme() {
  try { return parse(localStorage.getItem(KEY)) ?? base; } catch { return base; }
}

/** Restyles the site. The default theme needs no overrides, so it clears them. */
export function applyTheme(t: Theme) {
  const stock = encode(t) === encode(base);
  let el = document.getElementById(KEY);
  if (!el && !stock) { el = document.createElement("style"); el.id = KEY; document.head.append(el); }
  // Doubled selectors win over twirl.css wherever the bundler puts it.
  if (el) el.textContent = stock ? "" : themeCss(t, ":root:root", ":root.dark.dark");
  try { localStorage.setItem(KEY, encode(t)); } catch { /* private mode */ }
}

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio of two hex colors. */
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const hsl = (h: number, s: number, l: number) => {
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`;
};
/** A random theme that is still readable: tinted paper and ink, one bright accent, two deep ones. */
export function randomTheme(): Theme {
  const h = Math.random() * 360, r = (a: number, b: number) => a + Math.random() * (b - a);
  const ink = hsl(h + 180, r(0.2, 0.5), r(0.07, 0.12));
  let l = r(0.58, 0.66), accent = hsl(h, r(0.8, 1), l);
  while (contrast(accent, ink) < 5 && l < 0.9) accent = hsl(h, 0.9, (l += 0.03));
  return { paper: hsl(h, r(0.15, 0.6), r(0.94, 0.975)), ink, accent, accent2: hsl(h + r(130, 230), r(0.6, 0.9), 0.42), accent3: hsl(h + r(60, 110), r(0.45, 0.8), 0.3), radius: Math.round(r(0, 30)) };
}
