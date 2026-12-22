import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Suspense, useState } from "react";
import { categories, registry, SITE, type Entry } from "../../registry/meta";
import { WordWindow } from "../../registry/free/word-window";
import { StripeMarquee } from "../../registry/free/stripe-marquee";
import { RollLink } from "../../registry/free/roll-link";
import { FillButton } from "../../registry/free/fill-button";
import { TextReveal } from "../../registry/free/text-reveal";
import { CountUp } from "../../registry/free/count-up";
import { defaults, getComponent } from "./lib";
import { Badge, Code, Lazy, Section } from "./ui";

const thumb = (e: Entry) => {
  // Use a demo image that matches the component vibe for the index hover preview.
  const n = (registry.indexOf(e) % 24) + 1;
  return `/demo/${String(n).padStart(2, "0")}.webp`;
};

/** Scaled live render of a component. Mounted only when on screen. */
function Live({ entry, scale = 0.5, className = "" }: { entry: Entry; scale?: number; className?: string }) {
  const C = getComponent(entry);
  const pct = `${100 / scale}%`;
  return (
    <Lazy className={`relative overflow-hidden bg-[var(--twirl-surface)] ${className}`} fallback={<div className="h-full w-full" />}>
      {C ? (
        <div className="pointer-events-none absolute left-0 top-0 grid origin-top-left place-items-center" style={{ width: pct, height: pct, transform: `scale(${scale})` }}>
          <div className={entry.frame === "center" ? "" : "w-full"}><Suspense fallback={null}><C {...defaults(entry)} /></Suspense></div>
        </div>
      ) : (
        <img src={thumb(entry)} alt="" className="h-full w-full object-cover" />
      )}
    </Lazy>
  );
}

const SHOWCASE = ["curtain-preloader", "grid-dive", "folder-fan", "cursor-reveal", "text-vortex", "curtain-transition", "counter-loader", "ribbon-carousel"];

function Showcase() {
  const items = SHOWCASE.map((n) => registry.find((e) => e.name === n)!).filter(Boolean);
  const [i, setI] = useState(0);
  const e = items[i];
  const C = getComponent(e);
  return (
    <div className="grid gap-px overflow-hidden rounded-[var(--twirl-radius)] border border-[var(--twirl-border)] bg-[var(--twirl-border)] lg:grid-cols-[280px_1fr]">
      <ol className="bg-[var(--twirl-bg)]">
        {items.map((it, k) => (
          <li key={it.name}>
            <button onClick={() => setI(k)} className={`flex w-full items-baseline gap-4 border-b border-[var(--twirl-border)] px-5 py-4 text-left transition ${k === i ? "bg-[var(--twirl-fg)] text-[var(--twirl-bg)]" : "hover:bg-[var(--twirl-surface)]"}`}>
              <span className="font-mono text-[11px] opacity-60">0{k + 1}</span>
              <span className="text-xl font-medium tracking-tight">{it.title}</span>
              {it.tier === "pro" && <span className="label ml-auto !text-[9px] text-[var(--twirl-accent)]">Pro</span>}
            </button>
          </li>
        ))}
        <a href={`#/c/${e.name}`} className="label flex items-center justify-between px-5 py-4 text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]">Open & customize <span>→</span></a>
      </ol>
      <div className="relative min-h-[560px] bg-[var(--twirl-bg)]">
        <AnimatePresence mode="wait">
          <motion.div key={e.name} className="absolute inset-0 flex items-center" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}>
            {C ? <Suspense fallback={null}><C {...defaults(e)} loop /></Suspense> : <img src={thumb(e)} alt="" className="h-full w-full object-cover" />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function IndexList() {
  const [filter, setFilter] = useState<string>("All");
  const [hover, setHover] = useState<Entry | null>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 25 }), sy = useSpring(y, { stiffness: 250, damping: 25 });
  const shown = registry.filter((e) => filter === "All" || e.category === filter || (filter === "Free" && e.tier === "free") || (filter === "Pro" && e.tier === "pro"));
  return (
    <div onPointerMove={(ev) => { x.set(ev.clientX + 24); y.set(ev.clientY - 120); }}>
      <div className="flex flex-wrap gap-2">
        {["All", "Free", "Pro", ...categories].map((c) => (
          <button key={c} onClick={() => setFilter(c)} className={`label rounded-full border px-3 py-1.5 transition ${filter === c ? "border-[var(--twirl-fg)] bg-[var(--twirl-fg)] text-[var(--twirl-bg)]" : "border-[var(--twirl-border)] text-[var(--twirl-muted)] hover:text-[var(--twirl-fg)]"}`}>
            {c}
          </button>
        ))}
      </div>
      <ul className="mt-8 border-t border-[var(--twirl-border)]" onPointerLeave={() => setHover(null)}>
        {shown.map((e) => (
          <li key={e.name}>
            <a href={`#/c/${e.name}`} onPointerEnter={() => setHover(e)} className="group grid grid-cols-[48px_1fr_auto] items-baseline gap-4 border-b border-[var(--twirl-border)] py-4 transition-colors md:grid-cols-[64px_1fr_180px_120px]">
              <span className="font-mono text-xs text-[var(--twirl-muted)]">{String(registry.indexOf(e) + 1).padStart(2, "0")}</span>
              <span className="text-2xl font-medium tracking-tight transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 md:text-4xl">
                {e.title}
                {e.isNew && <sup className="label ml-2 !text-[9px] text-[var(--twirl-accent-3)]">New</sup>}
              </span>
              <span className="label hidden text-[var(--twirl-muted)] md:block">{e.category}</span>
              <span className="justify-self-end"><Badge tier={e.tier} /></span>
            </a>
          </li>
        ))}
      </ul>
      <AnimatePresence>
        {hover && (
          <motion.div
            className="pointer-events-none fixed left-0 top-0 z-40 hidden h-[200px] w-[300px] overflow-hidden rounded-[var(--twirl-radius)] shadow-2xl md:block"
            style={{ x: sx, y: sy }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
          >
            <Live key={hover.name} entry={hover} scale={0.375} className="h-full w-full" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Landing() {
  const free = registry.filter((e) => e.tier === "free").length;
  const pro = registry.length - free;
  const fresh = registry.filter((e) => e.isNew).slice(0, 6);

  return (
    <>
      {/* Hero */}
      <Section className="pb-10 pt-12 md:pt-20">
        <div className="label flex flex-wrap justify-between gap-2 text-[var(--twirl-muted)]">
          <span>Vol. 02 — Motion components for React</span>
          <span>{registry.length} components · {free} free · {pro} pro</span>
        </div>
        <div className="mt-8 font-semibold leading-[0.82] tracking-[-0.06em]" style={{ fontSize: "clamp(72px, 17vw, 260px)" }}>
          <span className="flex flex-wrap items-center">
            <WordWindow word="Twirl" at={3} windowWidth={1.2} className="!text-[1em] !font-semibold !tracking-[-0.06em]" />
          </span>
          <span className="font-serif font-normal italic tracking-[-0.03em] text-[var(--twirl-accent)]">interfaces</span>
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-xl text-lg leading-relaxed text-[var(--twirl-muted)]">
            Preloaders, image intros, animated type, galleries and scroll scenes, built like a studio site and packaged like a library. Copy the code, run one npx command, or paste a prompt into your AI editor.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`#/c/${registry[0].name}`}><FillButton variant="solid" size="lg">Browse the index</FillButton></a>
            <a href={SITE.github} target="_blank" rel="noreferrer"><FillButton size="lg">Star on GitHub</FillButton></a>
          </div>
        </div>
        <div className="mt-10 inline-flex items-center gap-3 rounded-full border border-[var(--twirl-border)] px-4 py-2 font-mono text-sm">
          <span className="text-[var(--twirl-accent)]">$</span> npx {SITE.cli}@latest add curtain-preloader
        </div>
      </Section>

      <StripeMarquee text="Twirl" rows={3} tilt={-3} className="!h-[340px]" />

      {/* Showcase */}
      <Section className="py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <h2 className="max-w-3xl text-5xl font-semibold leading-[0.95] tracking-tighter md:text-7xl">
            Intros that make people <span className="font-serif font-normal italic">stop scrolling.</span>
          </h2>
          <p className="label text-[var(--twirl-muted)]">(01) Showcase — live, not video</p>
        </div>
        <Showcase />
      </Section>

      {/* Stats */}
      <Section className="grid gap-px border-y border-[var(--twirl-border)] bg-[var(--twirl-border)] !px-0 sm:grid-cols-3">
        {[
          { to: registry.length, label: "Components", suffix: "" },
          { to: registry.reduce((n, e) => n + e.controls.length, 0), label: "Live controls", suffix: "+" },
          { to: 0, label: "Runtime deps besides Motion", suffix: "" },
        ].map((s) => (
          <div key={s.label} className="bg-[var(--twirl-bg)] px-6 py-10">
            <p className="text-7xl font-semibold tracking-tighter md:text-8xl"><CountUp to={s.to} suffix={s.suffix} /></p>
            <p className="label mt-2 text-[var(--twirl-muted)]">{s.label}</p>
          </div>
        ))}
      </Section>

      {/* New */}
      <Section className="py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-5xl font-semibold tracking-tighter md:text-7xl">Fresh <span className="font-serif font-normal italic">drops</span></h2>
          <p className="label text-[var(--twirl-muted)]">(02) New this volume</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fresh.map((e) => (
            <a key={e.name} href={`#/c/${e.name}`} className="group block">
              <Live entry={e} scale={0.5} className="aspect-[4/3] rounded-[var(--twirl-radius)] transition duration-500 group-hover:rounded-[calc(var(--twirl-radius)*4)]" />
              <div className="mt-3 flex items-baseline justify-between">
                <p className="text-xl font-medium tracking-tight">{e.title}</p>
                <Badge tier={e.tier} />
              </div>
              <p className="mt-1 text-sm text-[var(--twirl-muted)]">{e.description}</p>
            </a>
          ))}
        </div>
      </Section>

      {/* Index */}
      <Section className="py-24" id="index">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-5xl font-semibold tracking-tighter md:text-7xl">The <span className="font-serif font-normal italic">index</span></h2>
          <p className="label text-[var(--twirl-muted)]">(03) Hover a row for a live preview</p>
        </div>
        <IndexList />
      </Section>

      {/* Install */}
      <section className="bg-[var(--twirl-ink)] py-24 text-[var(--twirl-paper)]">
        <Section className="grid gap-12 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="label text-[var(--twirl-paper)]/50">(04) Three ways in</p>
            <TextReveal text="Install it your way." effect="rise" className="mt-4 !text-left text-5xl font-semibold tracking-tighter !text-[var(--twirl-paper)] md:text-7xl" />
            <ol className="mt-10 space-y-6">
              {[
                ["CLI", "Our zero-dependency CLI copies the file, the theme and installs what is missing."],
                ["shadcn", "Every free component is a shadcn registry item. Works with your existing setup."],
                ["Copy prompt", "One click gives your AI editor everything: install, props, theme, a11y rules."],
              ].map(([t, d], k) => (
                <li key={t} className="grid grid-cols-[40px_1fr] gap-4 border-t border-white/15 pt-4">
                  <span className="font-mono text-xs text-white/50">0{k + 1}</span>
                  <div><p className="text-xl font-medium">{t}</p><p className="mt-1 text-sm text-white/60">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0 space-y-3 self-end">
            <Code lang="bash" code={`# set up the theme once\nnpx ${SITE.cli}@latest init\n\n# add components\nnpx ${SITE.cli}@latest add hello-loader word-window card-fan`} />
            <Code lang="bash" code={`npx shadcn@latest add ${SITE.url}/r/hello-loader.json`} />
            <Code lang="bash" code={`# pro components\nexport TWIRL_LICENSE=your-key\nnpx ${SITE.cli}@latest add curtain-preloader folder-fan`} />
          </div>
        </Section>
      </section>

      {/* Pricing */}
      <Section className="py-24" id="pricing">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-5xl font-semibold tracking-tighter md:text-7xl">Pay once. <span className="font-serif font-normal italic">Ship forever.</span></h2>
          <p className="label text-[var(--twirl-muted)]">(05) Pricing</p>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[var(--twirl-radius)] border border-[var(--twirl-border)] bg-[var(--twirl-border)] md:grid-cols-3">
          {[
            { name: "Free", price: "$0", note: "MIT, forever", items: [`${free} components`, "CLI + shadcn registry", "Copy prompt", "Commercial use"], cta: "Start building", hi: false },
            { name: "Pro", price: "$49", note: "one-time, 1 developer", items: [`All ${registry.length} components`, "Every future drop", "Private CLI access", "Unlimited projects"], cta: "Get Pro", hi: true },
            { name: "Team", price: "$149", note: "one-time, up to 10 devs", items: ["Everything in Pro", "Shared license key", "Priority requests", "Invoice billing"], cta: "Get Team", hi: false },
          ].map((p) => (
            <div key={p.name} className={`flex flex-col p-8 ${p.hi ? "bg-[var(--twirl-accent)] text-[var(--twirl-ink)]" : "bg-[var(--twirl-bg)]"}`}>
              <p className="label">{p.name}</p>
              <p className="mt-6 text-7xl font-semibold tracking-tighter">{p.price}</p>
              <p className={`mt-1 text-sm ${p.hi ? "opacity-70" : "text-[var(--twirl-muted)]"}`}>{p.note}</p>
              <ul className="mt-8 flex-1 space-y-2 text-sm">
                {p.items.map((it) => <li key={it} className={`border-t pt-2 ${p.hi ? "border-black/15" : "border-[var(--twirl-border)]"}`}>{it}</li>)}
              </ul>
              {/* shortcut: no checkout wired yet, hook up Lemon Squeezy / Stripe before launch */}
              <button className={`mt-8 rounded-full py-3 text-sm font-medium transition ${p.hi ? "bg-[var(--twirl-ink)] text-[var(--twirl-paper)] hover:opacity-90" : "border border-[var(--twirl-fg)] hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]"}`}>{p.cta}</button>
            </div>
          ))}
        </div>
      </Section>

      {/* Outro */}
      <Section className="flex flex-col items-start gap-6 border-t border-[var(--twirl-border)] py-24">
        <p className="label text-[var(--twirl-muted)]">Got an idea for a component?</p>
        <RollLink href={SITE.github} size="xl">Let's make it move →</RollLink>
      </Section>
    </>
  );
}
