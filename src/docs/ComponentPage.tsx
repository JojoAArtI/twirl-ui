import { Suspense, useEffect, useRef, useState } from "react";
import { aiPrompt, installCmd, registry, shadcnCmd, SITE, type Control, type Entry } from "../../registry/meta";
import { GooeyText } from "../../registry/free/gooey-text";
import { Tile } from "./Gallery";
import { defaults, getComponent, getSource, navigate } from "./lib";
import { clean, fromUrl, passed, shuffle, toQuery } from "./props";
import { Badge, Code, CopyButton, Heart, PreviewBoundary, Tabs } from "./ui";

// Illustrations size to their container, so give them a sensible width
const WIDE = new Set(["agent-team", "team-invite", "ghosted-chat", "model-wheel", "side-folder"]);

// Buttons and loaders are tiny on a 1200px share image, so they are drawn at twice the size.
const SMALL = new Set(["capsule-loader", "fill-button", "magnetic-button", "shimmer-button", "shimmer-loader", "thinking-loader", "number-ticker", "blur-text-reveal", "pill-nav", "reaction-bar", "segmented-control", "dock", "hold-button", "splat-button", "status-button", "morph-menu", "gooey-tabs", "theme-toggle", "code-input", "elastic-slider", "avatar-stack", "wave-player"]);
const TALL = new Set(["liquid-image", "lens-image", "swipe-deck", "viewfinder", "unfold-window", "notification-stack", "progress-tracker", "spotlight-card", "paper-fold"]);

function ControlInput({ c, value, onChange }: { c: Control; value: unknown; onChange: (v: unknown) => void }) {
  const base = "w-full rounded-md border border-[var(--twirl-border)] bg-transparent px-2 py-1.5 text-sm outline-none focus:border-[var(--twirl-accent)]";
  switch (c.type) {
    case "select":
      return (
        <div className="flex flex-wrap gap-1">
          {c.options.map((o) => (
            <button key={o} onClick={() => onChange(o)} className={`rounded-full px-3 py-1 text-[13px] font-medium transition ${value === o ? "bg-[var(--twirl-fg)] text-[var(--twirl-bg)]" : "border border-[var(--twirl-border)] text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]"}`}>{o}</button>
          ))}
        </div>
      );
    case "range":
      return (
        <div className="flex items-center gap-3">
          <input type="range" min={c.min} max={c.max} step={c.step} value={value as number} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-[var(--twirl-accent)]" />
          <span className="w-12 text-right font-mono text-xs text-[var(--twirl-muted)]">{String(value)}</span>
        </div>
      );
    case "boolean":
      return (
        <button role="switch" aria-checked={!!value} onClick={() => onChange(!value)} className={`relative h-5 w-9 rounded-full transition ${value ? "bg-[var(--twirl-accent)]" : "bg-[var(--twirl-fg)]/15"}`}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${value ? "left-[18px]" : "left-0.5"}`} />
        </button>
      );
    case "color":
      return <input type="color" value={value as string} onChange={(e) => onChange(e.target.value)} className="h-8 w-14 cursor-pointer rounded border border-[var(--twirl-border)] bg-transparent" />;
    case "text":
      return <input type="text" value={value as string} onChange={(e) => onChange(e.target.value)} className={base} />;
  }
}

function usage(e: Entry, props: Record<string, unknown>) {
  const p = e.controls
    .filter((c) => props[c.key] !== c.default)
    .map((c) => (typeof props[c.key] === "string" ? `${c.key}="${props[c.key]}"` : `${c.key}={${JSON.stringify(props[c.key])}}`));
  return `import { ${e.exportName} } from "@/components/twirl/${e.name}";\n\nexport default function Demo() {\n  return <${e.exportName}${p.length ? " " + p.join(" ") : ""} />;\n}`;
}

const BOX = "rounded-[var(--twirl-radius)] border border-[var(--twirl-border)]";

/** bare drops the box around it, for the full-screen and phone views. */
export function Preview({ entry, props: all, height = "min-h-[460px]", bare }: { entry: Entry; props: Record<string, unknown>; height?: string; bare?: boolean }) {
  const C = getComponent(entry);
  const props = passed(entry, all), box = bare ? "" : BOX;
  const scroller = useRef<HTMLDivElement>(null);
  if (!C) {
    return (
      <figure className="overflow-hidden rounded-[var(--twirl-radius)] border border-[var(--twirl-border)] bg-[var(--twirl-surface)]">
        <img src={`/og/${entry.name}.jpg`} alt={`Still of the ${entry.title} component`} width={1200} height={630} className="h-auto w-full" />
        <figcaption className="p-4 text-center text-sm text-[var(--twirl-muted)]">Still image. Pro components play live once installed.</figcaption>
      </figure>
    );
  }
  if (entry.frame === "scroll") {
    return (
      <div ref={scroller} className={`relative overflow-y-auto bg-[var(--twirl-bg)] ${bare ? "h-screen" : "h-[520px]"} ${box}`}>
        <p className="label pt-8 text-center text-[var(--twirl-muted)]">Scroll inside</p>
        <C {...props} container={scroller} className={entry.name === "clip-reveal-image" ? "mx-auto mt-10" : undefined} />
        <div className="h-40" />
      </div>
    );
  }
  if (entry.frame === "full") {
    return <div className={`relative flex items-center overflow-hidden bg-[var(--twirl-bg)] ${box} ${bare ? "fill h-screen overflow-y-auto" : height}`}><C {...props} /></div>;
  }
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)] justify-items-center overflow-hidden p-5 md:p-10 ${entry.name === "morph-menu" ? "items-start" : "items-center"} ${box} ${height}`}
      style={{ background: "var(--twirl-surface)" }}
    >
      <div className={`flex w-full justify-center ${WIDE.has(entry.name) ? "mx-auto max-w-xl" : ""}`}><C {...props} /></div>
    </div>
  );
}

/** 1200x630 share image. Rendered in dev only, captured by scripts/og.mjs. */
export function OgCard({ entry }: { entry: Entry }) {
  return (
    <div className="h-[630px] w-[1200px] overflow-hidden p-5">
      <div style={{ zoom: SMALL.has(entry.name) ? 2 : TALL.has(entry.name) ? 0.8 : 1 }}><Suspense><Preview entry={entry} props={defaults(entry)} height={SMALL.has(entry.name) ? "h-[260px]" : TALL.has(entry.name) ? "h-[650px]" : "h-[520px]"} /></Suspense></div>
      <div className="flex h-[90px] items-center justify-between px-2 text-[40px] font-extrabold tracking-[-0.03em]">
        <span>{entry.title}</span><span className="text-[var(--twirl-muted)]">Twirl UI</span>
      </div>
    </div>
  );
}

/** One component alone on the page. The settings come from the address, then live from the page that embeds it. */
export function Frame({ entry }: { entry: Entry }) {
  const [props, setProps] = useState(() => fromUrl(entry));
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.source === parent && e.data?.twirl) setProps(clean(entry, e.data.twirl)); };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [entry]);
  return <PreviewBoundary><Suspense><Preview bare entry={entry} props={props} height="min-h-screen" /></Suspense></PreviewBoundary>;
}

const frameUrl = (e: Entry, props: Record<string, unknown>) => { const q = toQuery(e, props); return `/?frame=${e.name}${q && `&${q}`}`; };

/** A real 390px page in an iframe, so breakpoints and touch layouts behave like on a phone. */
function Phone({ entry, props }: { entry: Entry; props: Record<string, unknown> }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => frameUrl(entry, props));
  const send = () => ref.current?.contentWindow?.postMessage({ twirl: props }, location.origin);
  useEffect(send, [props]);
  return (
    <div className="grid place-items-center rounded-[var(--twirl-radius)] bg-[var(--twirl-surface)] p-5">
      <iframe ref={ref} src={src} onLoad={send} title={`${entry.title} on a phone`} className="h-[700px] w-full max-w-[406px] rounded-[44px] border-8 border-[var(--twirl-ink)] bg-[var(--twirl-bg)]" />
    </div>
  );
}

const pill = "label rounded-full bg-[var(--twirl-surface)] px-4 py-2 transition hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]";
const VIEWS = ["preview", "phone", "code"] as const;
const RUNNERS = { npm: "npx", pnpm: "pnpm dlx", bun: "bunx" };

export function ComponentPage({ entry }: { entry: Entry }) {
  const [props, setProps] = useState(() => fromUrl(entry));
  const [view, setView] = useState<(typeof VIEWS)[number]>("preview");
  const [inst, setInst] = useState<keyof typeof RUNNERS | "shadcn">("npm");
  const [replay, setReplay] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { getSource(entry)?.then(setSrc); }, [entry]);
  const idx = registry.indexOf(entry);
  const next = registry[(idx + 1) % registry.length], prev = registry[(idx - 1 + registry.length) % registry.length];
  const query = toQuery(entry, props);
  const playable = !!getComponent(entry);
  const related = registry.filter((e) => e.category === entry.category && e !== entry);
  const at = related.findIndex((e) => registry.indexOf(e) > idx);
  const near = [...related.slice(Math.max(at, 0)), ...related].filter((e, i, all) => all.indexOf(e) === i).slice(0, 3);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      if (e.key === "j") navigate(`/c/${next.name}`);
      if (e.key === "k") navigate(`/c/${prev.name}`);
      if (e.key === "r") setReplay((r) => r + 1);
      if (e.key === "s" && entry.controls.length) setProps(shuffle(entry));
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [entry, next, prev]);

  return (
    <article className="max-w-5xl">
      <p className="label text-[var(--twirl-muted)]">{entry.category}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <GooeyText as="h1" trigger="mount" duration={0.9} text={entry.title} className="text-5xl md:text-[84px]" />
        <Badge tier={entry.tier} />
        {entry.isNew && <span className="label rounded-full bg-[var(--twirl-fg)] px-2.5 py-0.5 !text-xs text-[var(--twirl-bg)]">New</span>}
        <Heart name={entry.name} title={entry.title} className="bg-[var(--twirl-surface)]" />
      </div>
      <p className="mt-4 max-w-2xl text-lg text-[var(--twirl-muted)]">{entry.description}</p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={VIEWS.filter((v) => v !== "phone" || playable)} value={view} onChange={setView} />
        <div className="flex flex-wrap gap-2">
          {entry.controls.length > 0 && <button title="Random settings (S)" onClick={() => setProps(shuffle(entry))} className={pill}>Shuffle</button>}
          <button title="Play again (R)" onClick={() => setReplay((r) => r + 1)} className={pill}>Replay</button>
          <button onClick={() => setProps(defaults(entry))} className={pill}>Reset</button>
          <CopyButton text={aiPrompt(entry, props)} label="Copy prompt" className="!border-[var(--twirl-accent)] !bg-[var(--twirl-accent)] !text-[var(--twirl-ink)]" />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_260px]">
        <div key={replay} className="min-w-0">
          {view === "preview" ? (
            <PreviewBoundary><Suspense fallback={<div className="min-h-[460px] animate-pulse rounded-[var(--twirl-radius)] bg-[var(--twirl-surface)]" />}><Preview entry={entry} props={props} /></Suspense></PreviewBoundary>
          ) : view === "phone" ? (
            <Phone entry={entry} props={props} />
          ) : entry.tier === "free" ? (
            src ? <Code code={src} maxH="max-h-[460px]" /> : <div className="min-h-[460px] animate-pulse rounded-[var(--twirl-radius)] bg-[#1a1a1a]" />
          ) : (
            <div className="grid min-h-[460px] place-items-center rounded-[var(--twirl-radius)] border border-[var(--twirl-border)] bg-[var(--twirl-surface)] p-8 text-center">
              <div>
                <p className="text-lg font-medium">Pro source is delivered by the CLI</p>
                <p className="mt-2 text-sm text-[var(--twirl-muted)]">Set <code className="font-mono text-[var(--twirl-fg)]">TWIRL_LICENSE</code> and run the install command below.</p>
                <a href="/#pricing" className="mt-5 inline-block rounded-full bg-[var(--twirl-fg)] px-5 py-2 text-sm font-medium text-[var(--twirl-bg)]">Get Pro</a>
              </div>
            </div>
          )}
        </div>
        <div className="rounded-[var(--twirl-radius)] bg-[var(--twirl-surface)] p-5">
          <p className="mb-4 text-lg font-extrabold tracking-[-0.02em]">Customize</p>
          <div className="space-y-4">
            {!entry.controls.length && <p className="text-sm text-[var(--twirl-muted)]">Pass your own images and content as props. See usage below.</p>}
            {entry.controls.map((c) => (
              <label key={c.key} className="block">
                <span className="label mb-1.5 block !text-[13px]">{c.label}</span>
                <ControlInput c={c} value={props[c.key]} onChange={(v) => setProps((p) => ({ ...p, [c.key]: v }))} />
              </label>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <CopyButton text={`${SITE.url}/c/${entry.name}${query && `?${query}`}`} label="Copy link" />
            {playable && <a href={frameUrl(entry, props)} target="_blank" className="label rounded-full border border-[var(--twirl-border)] px-3 py-1.5 transition hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]">Full screen</a>}
            {entry.tier === "free" && <a href={`https://v0.app/chat/api/open?url=${encodeURIComponent(`${SITE.url}/r/${entry.name}.json`)}`} target="_blank" rel="noreferrer" className="label rounded-full border border-[var(--twirl-border)] px-3 py-1.5 transition hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]">Open in v0</a>}
          </div>
        </div>
      </div>

      <h2 className="mt-12 text-3xl font-extrabold tracking-[-0.03em]">Installation</h2>
      <div className="mt-3"><Tabs tabs={[...(Object.keys(RUNNERS) as (keyof typeof RUNNERS)[]), "shadcn"]} value={inst} onChange={setInst} /></div>
      <div className="mt-3"><Code lang="bash" code={inst === "shadcn" ? shadcnCmd(entry) : `${entry.tier === "pro" ? "export TWIRL_LICENSE=your-key\n" : ""}${installCmd(entry).replace("npx", RUNNERS[inst])}`} /></div>
      {entry.tier === "pro" && inst === "shadcn" && <p className="mt-2 text-xs text-[var(--twirl-muted)]">The shadcn registry serves free components only. Use the Twirl CLI for Pro.</p>}

      <h2 className="mt-10 text-3xl font-extrabold tracking-[-0.03em]">Usage</h2>
      <p className="mt-1 text-sm text-[var(--twirl-muted)]">Updates live as you change the controls.</p>
      <div className="mt-3"><Code code={usage(entry, props)} /></div>

      <h2 className="mt-10 text-3xl font-extrabold tracking-[-0.03em]">Props</h2>
      <div className="mt-3 overflow-x-auto rounded-[var(--twirl-radius)] border border-[var(--twirl-border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--twirl-fg)]/[0.03] text-[var(--twirl-muted)]"><tr><th className="px-4 py-2 font-medium">Prop</th><th className="px-4 py-2 font-medium">Type</th><th className="px-4 py-2 font-medium">Default</th></tr></thead>
          <tbody>
            {entry.controls.map((c) => (
              <tr key={c.key} className="border-t border-[var(--twirl-border)]">
                <td className="px-4 py-2 font-mono font-medium">{c.key}</td>
                <td className="px-4 py-2 font-mono text-[var(--twirl-muted)]">{c.type === "select" ? c.options.map((o) => `"${o}"`).join(" | ") : c.type === "range" ? "number" : c.type === "boolean" ? "boolean" : "string"}</td>
                <td className="px-4 py-2 font-mono text-[var(--twirl-muted)]">{JSON.stringify(c.default)}</td>
              </tr>
            ))}
            <tr className="border-t border-[var(--twirl-border)]"><td className="px-4 py-2 font-mono font-medium">className</td><td className="px-4 py-2 font-mono text-[var(--twirl-muted)]">string</td><td className="px-4 py-2 font-mono text-[var(--twirl-muted)]">""</td></tr>
          </tbody>
        </table>
      </div>

      <h2 className="mt-14 text-3xl font-extrabold tracking-[-0.03em]">More {entry.category.toLowerCase().replace("ai", "AI")}</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{near.map((e) => <Tile key={e.name} entry={e} />)}</div>

      <nav aria-label="Previous and next component" className="mt-12 grid gap-3 sm:grid-cols-2">
        {[[prev, "Previous", "K"], [next, "Next", "J"]].map(([e, label, key]) => (
          <a key={label as string} href={`/c/${(e as Entry).name}`} className="flex items-center justify-between rounded-[var(--twirl-radius)] bg-[var(--twirl-surface)] p-5 transition hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]">
            <span><span className="block text-sm opacity-60">{label as string}</span><span className="text-xl font-extrabold tracking-[-0.02em]">{(e as Entry).title}</span></span>
            <kbd className="hidden rounded border border-current px-1.5 font-mono text-xs opacity-50 md:block">{key as string}</kbd>
          </a>
        ))}
      </nav>
    </article>
  );
}
