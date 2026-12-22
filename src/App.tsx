import { useEffect, useState } from "react";
import { categories, registry, SITE } from "../registry/meta";
import { find } from "./docs/lib";
import { Landing } from "./docs/Landing";
import { ComponentPage } from "./docs/ComponentPage";
import { Logo } from "./docs/ui";
import { Search } from "./docs/Search";

const accents = [
  { name: "Signal", a: "#ff5a1f" },
  { name: "Klein", a: "#2440ff" },
  { name: "Court", a: "#1f7a52" },
  { name: "Acid", a: "#d4ff3a" },
  { name: "Rose", a: "#ff4f9a" },
] as const;

function useRoute() {
  const [r, setR] = useState(location.hash.replace(/^#\/?/, ""));
  useEffect(() => {
    const on = () => { setR(location.hash.replace(/^#\/?/, "")); window.scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return r;
}

export function App() {
  const route = useRoute();
  const [dark, setDark] = useState(() => localStorage.getItem("k-dark") === "1");
  const [accent, setAccent] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("k-dark", dark ? "1" : "0");
  }, [dark]);
  useEffect(() => { document.documentElement.style.setProperty("--k-accent", accents[accent].a); }, [accent]);

  const comp = route.startsWith("c/") ? find(route.slice(2)) : undefined;
  const pro = registry.filter((e) => e.tier === "pro").length;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-[var(--k-border)] bg-[var(--k-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-6">
          <Logo />
          <nav className="label hidden items-center gap-6 text-[var(--k-muted)] md:flex">
            <a href={`#/c/${registry[0].name}`} className="hover:text-[var(--k-fg)]">Index ({registry.length})</a>
            <a href="#/" onClick={() => setTimeout(() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" }), 50)} className="hover:text-[var(--k-fg)]">Pricing</a>
            <a href={SITE.github} target="_blank" rel="noreferrer" className="hover:text-[var(--k-fg)]">GitHub ↗</a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Search />
            <div className="hidden items-center gap-1.5 sm:flex">
              {accents.map((t, i) => (
                <button
                  key={t.name}
                  title={t.name}
                  aria-label={`${t.name} accent`}
                  onClick={() => setAccent(i)}
                  className={`h-4 w-4 rounded-full transition ${accent === i ? "scale-125 ring-2 ring-[var(--k-fg)] ring-offset-2 ring-offset-[var(--k-bg)]" : "opacity-70 hover:opacity-100"}`}
                  style={{ background: t.a }}
                />
              ))}
            </div>
            <button onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode" className="label rounded-full border border-[var(--k-border)] px-3 py-1.5 hover:bg-[var(--k-fg)] hover:text-[var(--k-bg)]">
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </div>
      </header>

      {comp ? (
        <div className="mx-auto flex max-w-[1400px] gap-10 px-6">
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto py-8 lg:block">
            {categories.map((cat) => {
              const items = registry.filter((e) => e.category === cat);
              return (
                <div key={cat} className="mb-6">
                  <p className="label mb-2 flex justify-between text-[var(--k-muted)]">{cat}<span>{String(items.length).padStart(2, "0")}</span></p>
                  {items.map((e) => (
                    <a key={e.name} href={`#/c/${e.name}`} className={`flex items-center justify-between border-l py-1 pl-3 text-sm transition ${e.name === comp.name ? "border-[var(--k-accent)] font-medium text-[var(--k-fg)]" : "border-[var(--k-border)] text-[var(--k-muted)] hover:text-[var(--k-fg)]"}`}>
                      {e.title}
                      <span className="flex gap-1">
                        {e.isNew && <span className="h-1.5 w-1.5 rounded-full bg-[var(--k-accent-3)]" title="New" />}
                        {e.tier === "pro" && <span className="font-mono text-[9px] text-[var(--k-accent)]">PRO</span>}
                      </span>
                    </a>
                  ))}
                </div>
              );
            })}
          </aside>
          <main className="min-w-0 flex-1 py-8"><ComponentPage key={comp.name} entry={comp} /></main>
        </div>
      ) : (
        <Landing />
      )}

      <footer className="border-t border-[var(--k-border)]">
        <div className="label mx-auto flex max-w-[1400px] flex-wrap justify-between gap-4 px-6 py-8 text-[var(--k-muted)]">
          <span>{SITE.name}® — {registry.length - pro} free · {pro} pro</span>
          <span>Free under MIT · Pro under commercial license</span>
        </div>
      </footer>
    </div>
  );
}
