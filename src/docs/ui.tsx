import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { highlight } from "sugar-high";
import { copy } from "./lib";

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => { if (await copy(text)) { setDone(true); setTimeout(() => setDone(false), 1400); } }}
      className={`label rounded-full border border-[var(--k-border)] px-3 py-1.5 transition hover:bg-[var(--k-fg)] hover:text-[var(--k-bg)] ${className}`}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function Code({ code, lang = "tsx", maxH = "max-h-[480px]" }: { code: string; lang?: string; maxH?: string }) {
  return (
    <div className="relative overflow-hidden rounded-[var(--k-radius)] bg-[#141413] text-[#efece4]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="label text-white/40">{lang}</span>
        <CopyButton text={code} className="!border-white/15 !text-white/80 hover:!bg-white hover:!text-black" />
      </div>
      <pre className={`sh overflow-auto p-4 font-mono text-[13px] leading-relaxed ${maxH}`}>
        <code dangerouslySetInnerHTML={{ __html: lang === "bash" ? escape(code) : highlight(code) }} />
      </pre>
    </div>
  );
}

const escape = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export function Badge({ tier }: { tier: "free" | "pro" }) {
  return tier === "pro" ? (
    <span className="label rounded-full bg-[var(--k-accent)] px-2 py-0.5 !text-[10px] text-[var(--k-ink)]">Pro</span>
  ) : (
    <span className="label rounded-full border border-[var(--k-border)] px-2 py-0.5 !text-[10px] text-[var(--k-muted)]">Free</span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="inline-flex rounded-full border border-[var(--k-border)] p-1">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)} className={`label rounded-full px-3 py-1 transition ${value === t ? "bg-[var(--k-fg)] text-[var(--k-bg)]" : "text-[var(--k-muted)] hover:text-[var(--k-fg)]"}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function Logo() {
  return (
    <a href="#/" className="flex items-baseline gap-1 text-lg font-semibold tracking-tight">
      Kinetic<span className="text-[var(--k-accent)]">®</span>
    </a>
  );
}

export function Section({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`mx-auto w-full max-w-[1400px] px-6 ${className}`}>{children}</section>;
}

/** Mount children only once they come near the viewport. Keeps 50+ live previews cheap. */
export function Lazy({ children, className = "", fallback }: { children: ReactNode; className?: string; fallback?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "200px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className}>{on ? children : fallback}</div>;
}

/** Keeps one broken demo from taking the whole docs site down. */
export class PreviewBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-[460px] place-items-center rounded-[var(--k-radius)] border border-[var(--k-border)] bg-[var(--k-surface)] p-8 text-center">
        <div>
          <p className="label text-[var(--k-accent)]">Preview crashed</p>
          <p className="mt-2 font-mono text-xs text-[var(--k-muted)]">{this.state.error.message}</p>
          <button onClick={() => this.setState({ error: null })} className="label mt-4 rounded-full border border-[var(--k-border)] px-3 py-1.5">Retry</button>
        </div>
      </div>
    );
  }
}
