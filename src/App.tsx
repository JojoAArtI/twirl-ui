import { motion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { categories, pages, pageTitle, registry, SITE } from "../registry/meta";
import { find, navigate } from "./docs/lib";
import { Landing } from "./docs/Landing";
import { ComponentPage, Frame, OgCard } from "./docs/ComponentPage";
import { Gallery } from "./docs/Gallery";
import { ThemeToggle } from "../registry/free/theme-toggle";
import { Logo } from "./docs/ui";
import { Search } from "./docs/Search";

const ThemeStudio = lazy(() => import("./docs/ThemeStudio").then((m) => ({ default: m.ThemeStudio })));

function readPath() {
  // Links shared before components had their own pages look like /#/c/name.
  const old = location.hash.match(/^#(\/c\/[\w-]+)$/);
  if (old) { history.replaceState(null, "", old[1]); scrollTo(0, 0); }
  return location.pathname.replace(/\/+$/, "") || "/";
}

function useRoute() {
  const [path, setPath] = useState(readPath);
  useEffect(() => {
    const onPop = () => flushSync(() => setPath(readPath()));
    // Plain clicks on links to our own pages skip the reload. New-tab clicks stay native.
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a:not([target])")?.getAttribute("href");
      if (!href || !/^\/($|#|c\/|components|theme)/.test(href) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(href);
    };
    addEventListener("popstate", onPop);
    document.addEventListener("click", onClick);
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => { removeEventListener("popstate", onPop); document.removeEventListener("click", onClick); };
  }, []);
  return path;
}

export function App() {
  const path = useRoute();
  const comp = path.startsWith("/c/") ? find(path.slice(3)) : undefined;
  // Search and "Next" can pick an item that is scrolled out of the sidebar.
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => { sidebar.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" }); }, [comp]);
  const pro = registry.filter((e) => e.tier === "pro").length;

  const page = pages.find((p) => p.path === path);
  useEffect(() => { document.title = page?.title ?? (comp || path === "/" ? pageTitle(comp) : `Page not found | ${SITE.name}`); }, [comp, page, path]);

  // Dev only: the page scripts/og.mjs photographs for share images.
  const og = import.meta.env.DEV && path.startsWith("/og/") ? find(path.slice(4)) : undefined;
  if (og) return <OgCard entry={og} />;
  // /?frame=name is one component alone on the page: the phone preview and the full-screen link.
  const framed = path === "/" ? find(new URLSearchParams(location.search).get("frame") ?? "") : undefined;
  if (framed) return <Frame entry={framed} />;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 bg-[var(--twirl-bg)]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-6">
          <Logo />
          <nav className="label hidden items-center gap-6 text-[var(--twirl-muted)] md:flex">
            <a href="/components" aria-current={path === "/components" ? "page" : undefined} className="hover:text-[var(--twirl-fg)] aria-[current]:text-[var(--twirl-fg)]">Components</a>
            <a href="/theme" aria-current={path === "/theme" ? "page" : undefined} className="hover:text-[var(--twirl-fg)] aria-[current]:text-[var(--twirl-fg)]">Theme studio</a>
            <a href="/#pricing" className="hover:text-[var(--twirl-fg)]">Pricing</a>
            <a href={SITE.github} target="_blank" rel="noreferrer" className="hover:text-[var(--twirl-fg)]">GitHub</a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Search />
            <ThemeToggle storageKey="twirl-dark" size={40} />
          </div>
        </div>
      </header>

      {comp ? (
        <div className="mx-auto flex max-w-[1400px] gap-10 px-6">
          <motion.aside ref={sidebar} layoutScroll layoutRoot className="sticky top-16 -ml-3 hidden h-[calc(100vh-4rem)] w-60 shrink-0 overflow-y-auto py-8 pr-3 lg:block">
            {categories.map((cat) => {
              const items = registry.filter((e) => e.category === cat);
              return (
                <div key={cat} className="mb-6">
                  <p className="label mb-2 flex justify-between px-3">{cat}<span>{items.length}</span></p>
                  {items.map((e) => (
                    <a key={e.name} href={`/c/${e.name}`} aria-current={e === comp ? "page" : undefined} className={`relative flex items-center justify-between rounded-full px-3 py-1.5 text-sm font-medium transition-colors duration-300 focus-visible:-outline-offset-2! ${e === comp ? "text-[var(--twirl-bg)]" : "text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]"}`}>
                      {e === comp && <motion.span layoutId="sidebar-pill" className="absolute inset-0 bg-[var(--twirl-fg)]" style={{ borderRadius: 999 }} transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
                      <span className="relative">{e.title}</span>
                      <span className="relative flex items-center gap-1.5">
                        {e.isNew && <span className="h-1.5 w-1.5 rounded-full bg-[var(--twirl-accent)]" title="New" />}
                        {e.tier === "pro" && <span className="text-[11px] font-semibold opacity-70">Pro</span>}
                      </span>
                    </a>
                  ))}
                </div>
              );
            })}
          </motion.aside>
          <motion.main key={comp.name} className="min-w-0 flex-1 py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}><ComponentPage entry={comp} /></motion.main>
        </div>
      ) : path === "/components" ? (
        <main><Gallery /></main>
      ) : path === "/theme" ? (
        <main className="min-h-screen"><Suspense><ThemeStudio /></Suspense></main>
      ) : path !== "/" ? (
        <main className="grid min-h-[70vh] place-items-center px-6 text-center"><div><h1 className="text-5xl font-extrabold tracking-[-0.03em]">Nothing here</h1><a href="/" className="mt-6 inline-block font-semibold underline underline-offset-4">Back to the start</a></div></main>
      ) : (
        <main><Landing /></main>
      )}

      <footer>
        <div className="label mx-auto flex max-w-[1400px] flex-wrap justify-between gap-4 px-6 py-8 text-[var(--twirl-muted)]">
          <span>{SITE.name}. {registry.length - pro} free components, {pro} pro.</span>
          <span className="flex flex-wrap gap-x-5 gap-y-2">{pages.map((p) => <a key={p.path} href={p.path} className="hover:text-[var(--twirl-fg)]">{p.label}</a>)}<a href="/llms.txt" target="_blank" className="hover:text-[var(--twirl-fg)]">llms.txt</a><a href={SITE.github} target="_blank" rel="noreferrer" className="hover:text-[var(--twirl-fg)]">GitHub</a></span>
          <span>Free under MIT. Pro under a commercial license.</span>
        </div>
      </footer>
    </div>
  );
}
