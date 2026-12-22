import { Suspense, useEffect, useRef, useState } from "react";
import { aiPrompt, installCmd, registry, shadcnCmd, type Control, type Entry } from "../../registry/meta";
import { defaults, getComponent, getSource } from "./lib";
import { Badge, Code, CopyButton, PreviewBoundary, Tabs } from "./ui";

function ControlInput({ c, value, onChange }: { c: Control; value: unknown; onChange: (v: unknown) => void }) {
  const base = "w-full rounded-md border border-[var(--k-border)] bg-transparent px-2 py-1.5 text-sm outline-none focus:border-[var(--k-accent)]";
  switch (c.type) {
    case "select":
      return (
        <div className="flex flex-wrap gap-1">
          {c.options.map((o) => (
            <button key={o} onClick={() => onChange(o)} className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition ${value === o ? "bg-[var(--k-fg)] text-[var(--k-bg)]" : "border border-[var(--k-border)] text-[var(--k-muted)] hover:text-[var(--k-fg)]"}`}>{o}</button>
          ))}
        </div>
      );
    case "range":
      return (
        <div className="flex items-center gap-3">
          <input type="range" min={c.min} max={c.max} step={c.step} value={value as number} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-[var(--k-accent)]" />
          <span className="w-12 text-right font-mono text-xs text-[var(--k-muted)]">{String(value)}</span>
        </div>
      );
    case "boolean":
      return (
        <button role="switch" aria-checked={!!value} onClick={() => onChange(!value)} className={`relative h-5 w-9 rounded-full transition ${value ? "bg-[var(--k-accent)]" : "bg-[var(--k-fg)]/15"}`}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${value ? "left-[18px]" : "left-0.5"}`} />
        </button>
      );
    case "color":
      return <input type="color" value={value as string} onChange={(e) => onChange(e.target.value)} className="h-8 w-14 cursor-pointer rounded border border-[var(--k-border)] bg-transparent" />;
    case "text":
      return <input type="text" value={value as string} onChange={(e) => onChange(e.target.value)} className={base} />;
  }
}

function usage(e: Entry, props: Record<string, unknown>) {
  const p = e.controls
    .filter((c) => props[c.key] !== c.default)
    .map((c) => (typeof props[c.key] === "string" ? `${c.key}="${props[c.key]}"` : `${c.key}={${JSON.stringify(props[c.key])}}`));
  return `import { ${e.exportName} } from "@/components/kinetic/${e.name}";\n\nexport default function Demo() {\n  return <${e.exportName}${p.length ? " " + p.join(" ") : ""} />;\n}`;
}

export function Preview({ entry, props, height = "min-h-[460px]" }: { entry: Entry; props: Record<string, unknown>; height?: string }) {
  const C = getComponent(entry);
  const scroller = useRef<HTMLDivElement>(null);
  if (!C) {
    return (
      <div className={`grid place-items-center rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-surface)] ${height}`}>
        <div className="text-center">
          <p className="label text-[var(--k-accent)]">Pro</p>
          <p className="mt-2 font-medium">Pro component</p>
          <p className="text-sm text-[var(--k-muted)]">Get a license to preview and install it.</p>
        </div>
      </div>
    );
  }
  if (entry.frame === "scroll") {
    return (
      <div ref={scroller} className="relative h-[520px] overflow-y-auto rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-bg)]">
        <p className="label pt-8 text-center text-[var(--k-muted)]">Scroll inside ↓</p>
        <C {...props} container={scroller} />
        <div className="h-40" />
      </div>
    );
  }
  if (entry.frame === "full") {
    return <div className={`relative flex items-center overflow-hidden rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-bg)] ${height}`}><C {...props} /></div>;
  }
  return (
    <div
      className={`grid place-items-center overflow-hidden rounded-[var(--k-radius)] border border-[var(--k-border)] p-10 ${height}`}
      style={{ background: "radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--k-accent) 10%, transparent), transparent 60%), var(--k-surface)" }}
    >
      <div className={`flex w-full justify-center ${entry.name === "spotlight-card" || entry.name === "beam-border" ? "mx-auto max-w-sm" : ""}`}><C {...props} /></div>
    </div>
  );
}

export function ComponentPage({ entry }: { entry: Entry }) {
  const [props, setProps] = useState<Record<string, unknown>>(() => defaults(entry));
  const [view, setView] = useState<"preview" | "code">("preview");
  const [inst, setInst] = useState<"cli" | "shadcn">("cli");
  const [replay, setReplay] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { getSource(entry)?.then(setSrc); }, [entry]);
  const idx = registry.indexOf(entry);
  const next = registry[(idx + 1) % registry.length];

  return (
    <article className="max-w-5xl">
      <p className="label text-[var(--k-muted)]">{String(idx + 1).padStart(2, "0")} — {entry.category}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <h1 className="text-5xl font-semibold tracking-tighter md:text-7xl">{entry.title}</h1>
        <Badge tier={entry.tier} />
        {entry.isNew && <span className="label rounded-full bg-[var(--k-accent-3)] px-2 py-0.5 !text-[10px] text-white">New</span>}
      </div>
      <p className="mt-3 max-w-2xl text-[var(--k-muted)]">{entry.description}</p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={["preview", "code"]} value={view} onChange={setView} />
        <div className="flex gap-2">
          <button onClick={() => setReplay((r) => r + 1)} className="label rounded-full border border-[var(--k-border)] px-3 py-1.5 hover:bg-[var(--k-fg)] hover:text-[var(--k-bg)]">↻ Replay</button>
          <button onClick={() => setProps(defaults(entry))} className="label rounded-full border border-[var(--k-border)] px-3 py-1.5 hover:bg-[var(--k-fg)] hover:text-[var(--k-bg)]">Reset</button>
          <CopyButton text={aiPrompt(entry, props)} label="✦ Copy prompt" className="!border-[var(--k-accent)] !bg-[var(--k-accent)] !text-[var(--k-ink)]" />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_260px]">
        <div key={replay} className="min-w-0">
          {view === "preview" ? (
            <PreviewBoundary><Suspense fallback={<div className="min-h-[460px] animate-pulse rounded-[var(--k-radius)] bg-[var(--k-surface)]" />}><Preview entry={entry} props={props} /></Suspense></PreviewBoundary>
          ) : entry.tier === "free" ? (
            src ? <Code code={src} maxH="max-h-[460px]" /> : <div className="min-h-[460px] animate-pulse rounded-[var(--k-radius)] bg-[#141413]" />
          ) : (
            <div className="grid min-h-[460px] place-items-center rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-surface)] p-8 text-center">
              <div>
                <p className="text-lg font-medium">Pro source is delivered by the CLI</p>
                <p className="mt-2 text-sm text-[var(--k-muted)]">Set <code className="font-mono text-[var(--k-fg)]">KINETIC_LICENSE</code> and run the install command below.</p>
                <a href="#/" onClick={() => setTimeout(() => document.getElementById("pricing")?.scrollIntoView(), 50)} className="mt-5 inline-block rounded-full bg-[var(--k-fg)] px-5 py-2 text-sm font-medium text-[var(--k-bg)]">Get Pro</a>
              </div>
            </div>
          )}
        </div>
        <div className="rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-surface)] p-4">
          <p className="label mb-4 text-[var(--k-muted)]">Customize</p>
          <div className="space-y-4">
            {!entry.controls.length && <p className="text-sm text-[var(--k-muted)]">Pass your own images and content as props. See usage below.</p>}
            {entry.controls.map((c) => (
              <label key={c.key} className="block">
                <span className="label mb-1.5 block !text-[10px] text-[var(--k-muted)]">{c.label}</span>
                <ControlInput c={c} value={props[c.key]} onChange={(v) => setProps((p) => ({ ...p, [c.key]: v }))} />
              </label>
            ))}
          </div>
        </div>
      </div>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">Installation</h2>
      <div className="mt-3"><Tabs tabs={["cli", "shadcn"]} value={inst} onChange={setInst} /></div>
      <div className="mt-3"><Code lang="bash" code={inst === "cli" ? (entry.tier === "pro" ? `export KINETIC_LICENSE=your-key\n${installCmd(entry)}` : installCmd(entry)) : shadcnCmd(entry)} /></div>
      {entry.tier === "pro" && inst === "shadcn" && <p className="mt-2 text-xs text-[var(--k-muted)]">The shadcn registry serves free components only. Use the Kinetic CLI for Pro.</p>}

      <h2 className="mt-10 text-2xl font-semibold tracking-tight">Usage</h2>
      <p className="mt-1 text-sm text-[var(--k-muted)]">Updates live as you change the controls.</p>
      <div className="mt-3"><Code code={usage(entry, props)} /></div>

      <h2 className="mt-10 text-2xl font-semibold tracking-tight">Props</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-[var(--k-border)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--k-fg)]/[0.03] text-[var(--k-muted)]"><tr><th className="px-4 py-2 font-medium">Prop</th><th className="px-4 py-2 font-medium">Type</th><th className="px-4 py-2 font-medium">Default</th></tr></thead>
          <tbody>
            {entry.controls.map((c) => (
              <tr key={c.key} className="border-t border-[var(--k-border)]">
                <td className="px-4 py-2 font-mono text-[var(--k-accent)]">{c.key}</td>
                <td className="px-4 py-2 font-mono text-[var(--k-muted)]">{c.type === "select" ? c.options.map((o) => `"${o}"`).join(" | ") : c.type === "range" ? "number" : c.type === "boolean" ? "boolean" : "string"}</td>
                <td className="px-4 py-2 font-mono text-[var(--k-muted)]">{JSON.stringify(c.default)}</td>
              </tr>
            ))}
            <tr className="border-t border-[var(--k-border)]"><td className="px-4 py-2 font-mono text-[var(--k-accent)]">className</td><td className="px-4 py-2 font-mono text-[var(--k-muted)]">string</td><td className="px-4 py-2 font-mono text-[var(--k-muted)]">""</td></tr>
          </tbody>
        </table>
      </div>

      <a href={`#/c/${next.name}`} className="mt-12 flex items-center justify-between rounded-[var(--k-radius)] border border-[var(--k-border)] p-5 transition hover:bg-[var(--k-fg)]/[0.03]">
        <span className="text-sm text-[var(--k-muted)]">Next</span>
        <span className="font-medium">{next.title} →</span>
      </a>
    </article>
  );
}
