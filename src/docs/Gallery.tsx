import { motion } from "motion/react";
import { Suspense, useEffect, useState } from "react";
import { categories, registry, SITE, type Entry } from "../../registry/meta";
import { GooeyText } from "../../registry/free/gooey-text";
import { defaults, getComponent, navigate } from "./lib";
import { passed } from "./props";
import { useSaved } from "./saved";
import { Badge, CopyButton, Heart, PreviewBoundary } from "./ui";

/** A still that comes alive while you point at it, so 100+ tiles cost nothing until used. */
export function Tile({ entry }: { entry: Entry }) {
  const [live, setLive] = useState(false);
  const C = live ? getComponent(entry) : null;
  return (
    <div className="relative" onPointerEnter={(e) => { if (e.pointerType === "mouse") setLive(true); }} onPointerLeave={() => setLive(false)}>
      <a href={`/c/${entry.name}`} className="block rounded-[calc(var(--twirl-radius)*1.25)]">
        <div className="relative aspect-[1200/545] overflow-hidden rounded-[calc(var(--twirl-radius)*1.25)] bg-[var(--twirl-surface)]">
          {/* Slightly oversized, to crop the frame and caption that belong to the share image. */}
          <img src={`/og/${entry.name}.jpg`} alt="" loading="lazy" width={1200} height={630} className="absolute left-1/2 top-0 w-[106%] max-w-none -translate-x-1/2 -translate-y-[5%]" />
          {C && (
            <motion.div inert aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="pointer-events-none absolute inset-0 bg-[var(--twirl-surface)]">
              <div className="absolute left-0 top-0 grid h-[200%] w-[200%] origin-top-left scale-50 place-items-center">
                <div className={entry.frame === "center" ? "flex w-full justify-center p-6" : "w-full"}><PreviewBoundary><Suspense fallback={null}><C {...passed(entry, defaults(entry))} /></Suspense></PreviewBoundary></div>
              </div>
            </motion.div>
          )}
        </div>
        <div className="mt-3 flex items-center gap-2 pr-12">
          <span className="truncate text-lg font-extrabold tracking-[-0.02em]">{entry.title}</span>
          {entry.isNew && <span className="label rounded-full bg-[var(--twirl-fg)] px-2 !text-[11px] text-[var(--twirl-bg)]">New</span>}
          {entry.tier === "pro" && <Badge tier="pro" />}
        </div>
      </a>
      <Heart name={entry.name} title={entry.title} className="!absolute -bottom-1 right-0" />
    </div>
  );
}

const SPECIAL = ["All", "New", "Saved", "Free", "Pro"];

function fromAddress() {
  const c = new URLSearchParams(location.search).get("c") ?? "All";
  return [...SPECIAL, ...categories].includes(c) ? c : "All";
}

export function Gallery() {
  const [filter, setFilter] = useState(fromAddress);
  const [q, setQ] = useState("");
  const saved = useSaved();
  // Shareable address, without a back-button stop for every filter click.
  useEffect(() => { history.replaceState(null, "", filter === "All" ? "/components" : `/components?c=${filter}`); }, [filter]);

  // The Components link in the header points here too and clears the filter.
  useEffect(() => {
    const on = () => { if (location.pathname === "/components") setFilter(fromAddress()); };
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);

  const pick = (f: string) => registry.filter((e) => f === "All" || e.category === f || (f === "New" && e.isNew) || (f === "Saved" && saved.includes(e.name)) || f.toLowerCase() === e.tier);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = pick(filter).filter((e) => words.every((w) => `${e.title} ${e.category} ${e.description} ${e.tier}`.toLowerCase().includes(w)));
  const install = `npx ${SITE.cli}@latest add ${saved.join(" ")}`;
  const nothingSaved = filter === "Saved" && !saved.length;

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <GooeyText as="h1" trigger="mount" duration={0.9} text="Components" className="text-[clamp(48px,8vw,120px)]" />
        <button onClick={() => navigate(`/c/${registry[Math.floor(Math.random() * registry.length)].name}`)} className="label rounded-full bg-[var(--twirl-accent)] px-6 py-3 text-[var(--twirl-ink)] transition hover:opacity-85">Surprise me</button>
      </div>

      <div className="sticky top-16 z-30 -mx-6 mt-6 bg-[var(--twirl-bg)]/90 px-6 py-3 backdrop-blur-xl">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter components" placeholder={`Filter ${registry.length} components`} className="mb-3 h-12 w-full rounded-full bg-[var(--twirl-surface)] px-6 text-lg font-medium placeholder:text-[var(--twirl-muted)]" />
        <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {[...SPECIAL, ...categories].map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); scrollTo(0, 0); }} className={`label relative shrink-0 rounded-full px-4 py-2 transition-colors duration-300 focus-visible:-outline-offset-2! ${filter === f ? "text-[var(--twirl-bg)]" : "text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]"}`}>
              {filter === f && <motion.span layoutId="gallery-pill" className="absolute inset-0 bg-[var(--twirl-fg)]" style={{ borderRadius: 999 }} transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
              <span className="relative">{f} <span className="opacity-60">{pick(f).length}</span></span>
            </button>
          ))}
        </div>
      </div>

      {filter === "Saved" && !nothingSaved && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--twirl-radius)] bg-[var(--twirl-surface)] p-4">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[13px]">{install}</code>
          <CopyButton text={install} label="Copy install" />
        </div>
      )}

      <p className="sr-only" aria-live="polite">{shown.length} components</p>
      <motion.ul key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((e) => <motion.li key={e.name} layout="position" transition={{ type: "spring", stiffness: 360, damping: 36 }}><Tile entry={e} /></motion.li>)}
      </motion.ul>
      {!shown.length && (
        <div className="py-[14vh] text-center">
          <p className="text-3xl font-extrabold tracking-[-0.03em]">{nothingSaved ? "Nothing saved yet" : `Nothing matches “${q}”`}</p>
          <p className="mt-3 text-[var(--twirl-muted)]">{nothingSaved ? "Tap the heart on any component, then install all of them with one command." : "Try a simpler word, or clear the filter."}</p>
        </div>
      )}
    </div>
  );
}
