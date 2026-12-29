import { useEffect, useState } from "react";
import { AvatarStack } from "../../registry/free/avatar-stack";
import { ElasticSlider } from "../../registry/free/elastic-slider";
import { FillButton } from "../../registry/free/fill-button";
import { GooeyTabs } from "../../registry/free/gooey-tabs";
import { GooeyText } from "../../registry/free/gooey-text";
import { InkFlow } from "../../registry/free/ink-flow";
import { MarkerText } from "../../registry/free/marker-text";
import { PromptBox } from "../../registry/free/prompt-box";
import { ScrubChart } from "../../registry/free/scrub-chart";
import { StatusButton } from "../../registry/free/status-button";
import { VoiceOrb } from "../../registry/free/voice-orb";
import { applyTheme, contrast, encode, loadTheme, parse, presets, randomTheme, themeCss, type Theme } from "./theme";
import { Code, CopyButton } from "./ui";

const FIELDS = [["paper", "Paper"], ["ink", "Ink"], ["accent", "Accent"], ["accent2", "Second"], ["accent3", "Third"]] as const;
const tile = "min-w-0 overflow-hidden rounded-[calc(var(--twirl-radius)*1.75)] bg-[var(--twirl-surface)]";

function Check({ label, a, b }: { label: string; a: string; b: string }) {
  const r = contrast(a, b);
  return <li className="flex justify-between gap-3"><span>{label}</span><span className="font-semibold tabular-nums text-[var(--twirl-fg)]">{r.toFixed(1)}:1, {r >= 4.5 ? "good" : r >= 3 ? "large text only" : "too low"}</span></li>;
}

export function ThemeStudio() {
  const [t, setT] = useState<Theme>(() => parse(new URLSearchParams(location.search).get("t")) ?? loadTheme());
  useEffect(() => { applyTheme(t); }, [t]);
  const set = (k: keyof Theme, v: string | number) => setT((o) => ({ ...o, [k]: v }));
  const css = themeCss(t);

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-10">
      <GooeyText as="h1" trigger="mount" duration={0.9} text="Theme studio" className="text-[clamp(48px,8vw,120px)]" />
      <p className="mt-4 max-w-2xl text-lg text-[var(--twirl-muted)]">Six values drive every component. Change them, watch the whole site follow, then paste the CSS into your project.</p>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className={`${tile} space-y-7 p-6 lg:sticky lg:top-20`}>
          <div className="grid grid-cols-4 gap-2">
            {presets.map((p) => {
              const on = encode(p.theme) === encode(t);
              return (
                <button key={p.name} aria-pressed={on} onClick={() => setT(p.theme)} className="min-w-0 text-center">
                  <span className={`block h-14 overflow-hidden border-2 transition ${on ? "border-[var(--twirl-fg)]" : "border-transparent hover:scale-105"}`} style={{ borderRadius: Math.min(p.theme.radius, 18), background: p.theme.paper }}>
                    <span className="flex h-full items-end"><i className="h-3/4 flex-1" style={{ background: p.theme.accent }} /><i className="h-1/2 flex-1" style={{ background: p.theme.accent2 }} /><i className="h-1/3 flex-1" style={{ background: p.theme.ink }} /></span>
                  </span>
                  <span className={`mt-1 block truncate text-xs font-semibold ${on ? "" : "text-[var(--twirl-muted)]"}`}>{p.name}</span>
                </button>
              );
            })}
          </div>
          <div className="space-y-3">
            {FIELDS.map(([k, label]) => (
              <label key={k} className="flex items-center justify-between font-semibold">
                {label}
                <span className="flex items-center gap-3 font-mono text-xs font-normal text-[var(--twirl-muted)]">{t[k]}<input type="color" value={t[k]} onChange={(e) => set(k, e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-[var(--twirl-border)] bg-transparent" /></span>
              </label>
            ))}
            <label className="flex items-center gap-4 font-semibold">Radius<input type="range" min={0} max={40} value={t.radius} onChange={(e) => set("radius", Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--twirl-accent)]" /><span className="w-10 text-right font-mono text-xs font-normal text-[var(--twirl-muted)]">{t.radius}px</span></label>
          </div>
          <ul className="space-y-1.5 text-sm text-[var(--twirl-muted)]">
            <Check label="Ink on paper" a={t.ink} b={t.paper} />
            <Check label="Ink on accent" a={t.ink} b={t.accent} />
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setT(randomTheme())} className="label rounded-full bg-[var(--twirl-accent)] py-2.5 text-[var(--twirl-ink)] transition hover:opacity-85">Surprise me</button>
            <button onClick={() => setT(presets[0].theme)} className="label rounded-full bg-[var(--twirl-bg)] py-2.5 transition hover:bg-[var(--twirl-fg)] hover:text-[var(--twirl-bg)]">Reset</button>
            <CopyButton text={css} label="Copy CSS" className="!border-0 !bg-[var(--twirl-fg)] !py-2.5 !text-[var(--twirl-bg)]" />
            <CopyButton text={`${location.origin}/theme?t=${encode(t)}`} label="Copy link" className="!border-0 bg-[var(--twirl-bg)] !py-2.5" />
          </div>
        </div>

        <div className="grid min-w-0 gap-4 md:grid-cols-6">
          <InkFlow className={`!h-[300px] md:col-span-4 ${tile}`} />
          <div className={`${tile} grid place-items-center py-6 md:col-span-2`}><VoiceOrb size={210} /></div>
          <div className={`${tile} grid place-items-center p-8 md:col-span-6`}><MarkerText text="Your brand, [everywhere] at [once]" className="!max-w-none" /></div>
          <div className={`${tile} grid place-items-center p-5 md:col-span-4`}><ScrubChart /></div>
          <div className={`${tile} flex flex-col items-center justify-center gap-6 p-6 md:col-span-2`}><FillButton size="lg">Start</FillButton><StatusButton /><AvatarStack size={52} more={8} /></div>
          <div className={`${tile} grid place-items-center p-6 md:col-span-3`}><GooeyTabs tabs={["Day", "Week", "Year"]} /></div>
          <div className={`${tile} grid place-items-center p-6 md:col-span-3`}><ElasticSlider /></div>
          <div className={`${tile} grid place-items-center p-6 md:col-span-6`}><PromptBox /></div>
          <div className="min-w-0 md:col-span-6"><Code lang="css" code={css} /></div>
        </div>
      </div>
    </div>
  );
}
