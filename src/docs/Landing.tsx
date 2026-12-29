import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Suspense, useState, type CSSProperties, type PointerEvent } from "react";
import { categories, registry, SITE, type Entry } from "../../registry/meta";
import { GooeyText } from "../../registry/free/gooey-text";
import { InkHero } from "../../registry/free/ink-hero";
import { InkDrip } from "../../registry/free/ink-drip";
import { FillButton } from "../../registry/free/fill-button";
import { defaults, getComponent, navigate } from "./lib";
import { passed } from "./props";
import { applyTheme, encode, loadTheme, presets } from "./theme";
import { Badge, Code, CopyButton, Lazy, PreviewBoundary, Section } from "./ui";

const BIG = "text-[clamp(44px,8vw,120px)]";

/** Scaled live render of a component. Mounted only when on screen. */
function Live({ entry, scale = 0.5, className = "" }: { entry: Entry; scale?: number; className?: string }) {
  const C = getComponent(entry);
  const pct = `${100 / scale}%`;
  return (
    <Lazy className={`relative overflow-hidden bg-[var(--twirl-surface)] ${className}`}>
      {C ? (
        <div inert className="pointer-events-none absolute left-0 top-0 grid origin-top-left place-items-center" style={{ width: pct, height: pct, transform: `scale(${scale})` }}>
          <div className={entry.frame === "center" ? "" : "w-full"}><PreviewBoundary><Suspense fallback={null}><C {...passed(entry, defaults(entry))} /></Suspense></PreviewBoundary></div>
        </div>
      ) : (
        // Pro sources are not in the public build, so show their still.
        <img src={`/og/${entry.name}.jpg`} alt="" className="h-full w-full object-cover" />
      )}
    </Lazy>
  );
}

/** Live preview that floats beside the cursor while a row is hovered. */
function useFloatingPreview() {
  const [hover, setHover] = useState<Entry | null>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 25 }), sy = useSpring(y, { stiffness: 250, damping: 25 });
  const onPointerMove = (e: PointerEvent) => {
    x.set(Math.min(e.clientX + 24, innerWidth - 340));
    y.set(Math.min(Math.max(e.clientY - 110, 80), innerHeight - 230));
  };
  const node = (
    <AnimatePresence>
      {hover && (
        <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-40 hidden h-[210px] w-[316px] overflow-hidden rounded-[var(--twirl-radius)] shadow-2xl ring-1 ring-[var(--twirl-border)] md:block" style={{ x: sx, y: sy }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
          <Live key={hover.name} entry={hover} scale={0.4} className="h-full w-full" />
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { setHover, onPointerMove, node };
}

// Free components only: the public build has no pro sources to run.
const SHOWCASE = ["scene-reel", "iris-stage", "ink-flow", "liquid-image", "wave-word", "flip-coin", "voice-orb", "model-wheel", "drag-bento", "agent-team"];

function Showcase() {
  const items = registry.filter((e) => SHOWCASE.includes(e.name)).sort((a, b) => SHOWCASE.indexOf(a.name) - SHOWCASE.indexOf(b.name));
  const [i, setI] = useState(0);
  const e = items[i];
  const C = getComponent(e)!;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-12">
      <ul className="flex gap-x-5 gap-y-1 overflow-x-auto pb-2 lg:flex-col lg:justify-center lg:overflow-visible lg:pb-0">
        {items.map((it, k) => (
          <li key={it.name} className="shrink-0">
            <button aria-pressed={k === i} onClick={() => setI(k)} className={`text-left text-2xl font-extrabold tracking-[-0.03em] transition-[color,translate] duration-300 lg:text-[34px] lg:leading-[1.25] ${k === i ? "text-[var(--twirl-fg)] lg:translate-x-3" : "text-[var(--twirl-muted)]/70 hover:text-[var(--twirl-fg)]"}`}>{it.title}</button>
          </li>
        ))}
      </ul>
      <div className="min-w-0">
        <div className="relative h-[440px] overflow-hidden rounded-[calc(var(--twirl-radius)*1.75)] bg-[var(--twirl-surface)] md:h-[600px]">
          <AnimatePresence mode="wait">
            <motion.div key={e.name} className="absolute inset-0 grid place-items-center overflow-hidden" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
              <div style={{ "--twirl-bg": "var(--twirl-surface)" } as CSSProperties} className={e.frame === "center" ? "w-full max-w-xl px-6 [&>*]:mx-auto" : "fill flex h-full w-full items-center"}><PreviewBoundary><Suspense fallback={null}><C {...passed(e, defaults(e))} /></Suspense></PreviewBoundary></div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <p className="max-w-xl text-[var(--twirl-muted)]">{e.description}</p>
          <a href={`/c/${e.name}`} className="font-semibold underline decoration-[var(--twirl-accent)] decoration-2 underline-offset-4">Customize it</a>
        </div>
      </div>
    </div>
  );
}

// The most visual free component in each category.
const FACE = ["hello-loader", "ascii-image", "wave-word", "card-fan", "marquee", "liquid-image", "drag-bento", "hold-button", "clip-reveal-image", "scrub-chart", "iris-stage", "ink-flow", "voice-orb"];

function Categories() {
  const { setHover, onPointerMove, node } = useFloatingPreview();
  return (
    <div onPointerMove={onPointerMove} onPointerLeave={() => setHover(null)}>
      <ul className="text-center">
        {categories.map((cat) => {
          const all = registry.filter((e) => e.category === cat);
          const first = all.find((e) => FACE.includes(e.name)) ?? all[0];
          return (
            <li key={cat}>
              <a href={`/components?c=${cat}`} onPointerEnter={() => setHover(first)} className="group inline-flex items-start justify-center">
                <GooeyText as="p" trigger="scrub" text={cat} className={`${BIG} !leading-[1.04] transition-colors duration-300 group-hover:text-[var(--twirl-accent)]`} />
                <span className="ml-2 mt-[0.6em] text-sm font-semibold text-[var(--twirl-muted)]">{all.length}</span>
              </a>
            </li>
          );
        })}
      </ul>
      {node}
    </div>
  );
}

/** Restyles the whole page from a row of swatches. */
function Themes() {
  const [now, setNow] = useState(() => encode(loadTheme()));
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div>
        <GooeyText text="Make it yours" className={BIG} />
        <p className="mt-6 max-w-lg text-lg text-[var(--twirl-muted)]">Every component reads the same few CSS variables. Pick a palette and this page follows. Build your own in the studio and copy the CSS.</p>
        <a href="/theme" className="mt-6 inline-block text-lg font-semibold underline decoration-[var(--twirl-accent)] decoration-2 underline-offset-4">Open the theme studio</a>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {presets.map(({ name, theme: t }) => (
          <button key={name} aria-pressed={encode(t) === now} onClick={() => { applyTheme(t); setNow(encode(t)); }} className="group flex aspect-[3/4] flex-col justify-between overflow-hidden p-4 text-left outline-offset-2 transition duration-500 hover:-translate-y-1.5 aria-pressed:outline-3 aria-pressed:outline-[var(--twirl-fg)]" style={{ background: t.accent, color: t.ink, borderRadius: t.radius }}>
            <span className="text-lg font-extrabold tracking-[-0.03em]">{name}</span>
            <span className="flex gap-1.5">{[t.paper, t.ink, t.accent2, t.accent3].map((c, i) => <i key={i} className="h-6 flex-1" style={{ background: c, borderRadius: t.radius / 3 }} />)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const PEEK = 14;
const byNew = [...registry].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));

function IndexList() {
  const [filter, setFilter] = useState<string>("All");
  const [all, setAll] = useState(false);
  const { setHover, onPointerMove, node } = useFloatingPreview();
  const shown = byNew.filter((e) => filter === "All" || e.category === filter || (filter === "New" && e.isNew) || filter.toLowerCase() === e.tier);
  const rows = all ? shown : shown.slice(0, PEEK);
  return (
    <div onPointerMove={onPointerMove}>
      <div className="flex flex-wrap gap-2">
        {["All", "New", "Free", "Pro", ...categories].map((c) => (
          <button key={c} aria-pressed={filter === c} onClick={() => { setFilter(c); setAll(false); }} className={`label rounded-full px-4 py-2 transition ${filter === c ? "bg-[var(--twirl-fg)] text-[var(--twirl-bg)]" : "bg-[var(--twirl-surface)] hover:bg-[var(--twirl-border)]"}`}>{c}</button>
        ))}
      </div>
      <ul className="mt-8" onPointerLeave={() => setHover(null)}>
        {rows.map((e) => (
          <li key={e.name}>
            <a href={`/c/${e.name}`} onPointerEnter={() => setHover(e)} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-[var(--twirl-border)] py-3.5 md:grid-cols-[1fr_180px_70px]">
              <span className="text-2xl font-extrabold tracking-[-0.03em] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 md:text-4xl">{e.title}</span>
              <span className="label hidden text-[var(--twirl-muted)] md:block">{e.category}</span>
              <span className="justify-self-end"><Badge tier={e.tier} /></span>
            </a>
          </li>
        ))}
      </ul>
      {!all && shown.length > PEEK && (
        <div className="mt-10 text-center"><FillButton variant="solid" size="lg" onClick={() => setAll(true)}>Show all {shown.length}</FillButton></div>
      )}
      {node}
    </div>
  );
}

// Goes into components.json. {name} is filled in by the shadcn CLI.
const AI_CONFIG = `{
  "registries": {
    "@twirl": "${SITE.url}/r/{name}.json"
  }
}`;
const card = "rounded-[calc(var(--twirl-radius)*1.75)]";

export function Landing() {
  const free = registry.filter((e) => e.tier === "free").length;
  const install = `npx ${SITE.cli}@latest add gooey-text`;
  const request = `${SITE.github}/issues/new?title=${encodeURIComponent("Pro access")}`;

  return (
    <>
      <section className="flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden px-6 pb-16 text-center">
        <InkHero as="h1" text={"Interfaces\nthat melt"} className="text-[clamp(62px,16.5vw,250px)]" />
        <p className="mt-4 max-w-xl text-balance text-lg leading-relaxed text-[var(--twirl-muted)] md:text-xl">
          {registry.length} animated React components. Copy the code, run one command, or hand the prompt to your AI editor.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <FillButton variant="solid" size="lg" onClick={() => navigate("/components")}>Browse components</FillButton>
          <div className="flex h-16 items-center gap-3 rounded-full bg-[var(--twirl-surface)] pl-6 pr-3 font-mono text-[13px]">
            <span className="hidden sm:inline">{install}</span><span className="sm:hidden">npx {SITE.cli}@latest</span>
            <CopyButton text={install} className="!border-0 bg-[var(--twirl-bg)]" />
          </div>
        </div>
      </section>

      <InkDrip src="/art/concert.webp" alt="Baroque painting of musicians crowded around a table, singing and playing lutes" />

      <Section className="py-[18vh]">
        <GooeyText as="p" trigger="scrub" className="max-w-[18em] text-[clamp(30px,5vw,76px)]" text="Text that condenses like ink. Photos that fan out like cards. Agents that show their work. Each one is a single file, and it is yours the second you copy it." />
      </Section>

      <Section className="pb-[18vh]"><Showcase /></Section>

      <InkDrip src="/art/night.webp" alt="Painting of a columned house among trees at night" className="[&_img]:brightness-75">
        <div className="mx-auto flex h-full max-w-[1400px] flex-col justify-end px-6 pb-10 md:pb-16">
          <GooeyText text="One command. Your code." className={`${BIG} max-w-[9em] !text-[var(--twirl-paper)]`} />
          <div className="mt-8 grid gap-3 lg:grid-cols-2">
            <Code lang="bash" code={`npx ${SITE.cli}@latest add gooey-text card-fan`} />
            <Code lang="bash" code={`npx shadcn@latest add ${SITE.url}/r/gooey-text.json`} />
          </div>
        </div>
      </InkDrip>

      <Section className="py-[16vh]"><Categories /></Section>

      <Section className="pb-[16vh]"><Themes /></Section>

      <Section className="pb-[16vh]">
        <GooeyText text="Your AI knows it" className={BIG} />
        <p className="mb-10 mt-6 max-w-2xl text-lg text-[var(--twirl-muted)]">Add the registry once and Claude Code, Cursor or any shadcn-ready agent can search, read and install Twirl by name. Or paste the prompt from any component page.</p>
        <div className="grid gap-3 lg:grid-cols-2">
          <Code lang="json" code={AI_CONFIG} />
          <div className="grid min-w-0 content-start gap-3">
            <Code lang="bash" code="npx shadcn@latest mcp init --client claude" />
            <Code lang="text" code={"Build a landing page hero with @twirl/ink-flow\nas the background and a @twirl/hold-button."} />
          </div>
        </div>
      </Section>

      <Section className="scroll-mt-24 pb-[16vh]" id="index">
        <GooeyText text="All of it" className={`mb-10 ${BIG}`} />
        <IndexList />
      </Section>

      <Section className="scroll-mt-24 pb-[16vh]" id="pricing">
        <GooeyText text="Pay once." className={BIG} />
        <GooeyText as="p" text="Ship forever." delay={0.2} className={`mb-12 ${BIG}`} />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { name: "Free", price: "$0", note: "MIT, forever", items: [`${free} components`, "CLI and shadcn registry", "Copy prompt", "Commercial use"], cta: "Start building", href: "/components", hi: false },
            { name: "Pro", price: "$49", note: "One-time, 1 developer", items: [`All ${registry.length} components`, "Every future drop", "Private CLI access", "Unlimited projects"], cta: "Request access", href: request, hi: true },
            { name: "Team", price: "$149", note: "One-time, up to 10 developers", items: ["Everything in Pro", "Shared license key", "Priority requests", "Invoice billing"], cta: "Request access", href: request, hi: false },
          ].map((p) => (
            <div key={p.name} className={`flex flex-col p-8 ${card} ${p.hi ? "bg-[var(--twirl-accent)] text-[var(--twirl-ink)]" : "bg-[var(--twirl-surface)]"}`}>
              <h3 className="text-2xl font-extrabold tracking-[-0.03em]">{p.name}</h3>
              <p className="mt-6 text-7xl font-extrabold tracking-[-0.04em]">{p.price}</p>
              <p className={`mt-1 ${p.hi ? "" : "text-[var(--twirl-muted)]"}`}>{p.note}</p>
              <ul className="mt-8 flex-1 space-y-2">{p.items.map((it) => <li key={it}>{it}</li>)}</ul>
              {/* shortcut: requests go to GitHub issues, swap for a checkout link once payments are live */}
              <a href={p.href} {...(p.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className={`mt-8 rounded-full py-4 text-center font-semibold transition hover:opacity-85 ${p.hi ? "bg-[var(--twirl-ink)] text-[var(--twirl-paper)]" : "bg-[var(--twirl-fg)] text-[var(--twirl-bg)]"}`}>{p.cta}</a>
            </div>
          ))}
        </div>
      </Section>

      <InkDrip src="/art/parasol.webp" alt="Monet's painting of a woman with a green parasol and a boy on a windy hill" />
      <section className="flex min-h-[80svh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <InkHero text={"Now make\nit move"} className="text-[clamp(56px,13vw,200px)]" />
        <a href={SITE.github} target="_blank" rel="noreferrer" className="mt-6 text-lg font-semibold underline decoration-[var(--twirl-accent)] decoration-2 underline-offset-4">Star it on GitHub</a>
      </section>
    </>
  );
}
