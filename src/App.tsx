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
  const [dark, setDark] = useState(() => localStorage.getItem("twirl-dark") === "1");
  const [accent, setAccent] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("twirl-dark", dark ? "1" : "0");
  }, [dark]);
  useEffect(() => { document.documentElement.style.setProperty("--twirl-accent", accents[accent].a); }, [accent]);

  const comp = route.startsWith("c/") ? find(route.slice(2)) : undefined;
  const pro = registry.filter((e) => e.tier === "pro").length;

  useEffect(() => { document.title = comp ? `${comp.title} | ${SITE.name}` : `${SITE.name} | Animated React components`; }, [comp]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 bg-[var(--twirl-bg)]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-6">
          <Logo />
          <nav className="label hidden items-center gap-6 text-[var(--twirl-muted)] md:flex">
            <a href="#/c/ink-hero" className="hover:text-[var(--twirl-fg)]">Components</a>
            <a href="#/" onClick={() => setTimeout(() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" }), 50)} className="hover:text-[var(--twirl-fg)]">Pricing</a>
            <a href={SITE.github} target="_blank" rel="noreferrer" className="hover:text-[var(--twirl-fg)]">GitHub</a>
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
                  className={`h-4 w-4 rounded-full transition ${accent === i ? "scale-125 ring-2 ring-[var(--twirl-fg)] ring-offset-2 ring-offset-[var(--twirl-bg)]" : "opacity-70 hover:opacity-100"}`}
                  style={{ background: t.a }}
                />
              ))}
            </div>
            <button onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode" className="label rounded-full bg-[var(--twirl-surface)] px-4 py-2 hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]">
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </div>
      </header>

      {comp ? (
        <div className="mx-auto flex max-w-[1400px] gap-10 px-6">
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 overflow-y-auto py-8 pr-3 lg:block">
            {categories.map((cat) => {
              const items = registry.filter((e) => e.category === cat);
              return (
                <div key={cat} className="mb-6">
                  <p className="label mb-2 flex justify-between">{cat}<span>{items.length}</span></p>
                  {items.map((e) => (
                    <a key={e.name} href={`#/c/${e.name}`} className={`flex items-center justify-between rounded-full px-3 py-1.5 text-sm transition ${e.name === comp.name ? "bg-[var(--twirl-fg)] font-semibold text-[var(--twirl-bg)]" : "-ml-3 text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]"}`}>
                      {e.title}
                      <span className="flex items-center gap-1.5">
                        {e.isNew && <span className="h-1.5 w-1.5 rounded-full bg-[var(--twirl-accent)]" title="New" />}
                        {e.tier === "pro" && <span className="text-[11px] font-semibold opacity-70">Pro</span>}
                      </span>
                    </a>
                  ))}
                </div>
              );
            })}
          </aside>
          <main className="min-w-0 flex-1 py-8"><ComponentPage key={comp.name} entry={comp} /></main>
        </div>
      ) : route.startsWith("c/") ? (
        <main className="grid min-h-[70vh] place-items-center px-6 text-center"><div><h1 className="text-5xl font-extrabold tracking-[-0.03em]">No component here</h1><a href="#/" className="mt-6 inline-block font-semibold underline underline-offset-4">Back to the start</a></div></main>
      ) : (
        <main><Landing /></main>
      )}

      <footer>
        <div className="label mx-auto flex max-w-[1400px] flex-wrap justify-between gap-4 px-6 py-8 text-[var(--twirl-muted)]">
          <span>{SITE.name}. {registry.length - pro} free components, {pro} pro.</span>
          <span>Free under MIT. Pro under a commercial license.</span>
        </div>
      </footer>
    </div>
  );
}
