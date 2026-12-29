"use client";
import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SceneReelProps = {
  /** One scene per line, split with |. */
  scenes?: string;
  /** The cuts, in order, split with commas: whip, zoom, iris, drop, spin, fold. */
  cuts?: string;
  /** Seconds each scene stays. */
  hold?: number;
  /** Seconds per cut. */
  duration?: number;
  /** Strength of the motion blur. */
  blur?: number;
  autoPlay?: boolean;
  /** [background, text] per scene, repeated. */
  palette?: [string, string][];
  className?: string;
};

const INK = "var(--twirl-ink,#1a1a1a)", PAPER = "var(--twirl-paper,#f6f6f6)";
const COLORS: [string, string][] = [[INK, PAPER], ["var(--twirl-accent,#ff5a1f)", INK], [PAPER, INK], ["var(--twirl-accent-2,#2440ff)", PAPER], ["var(--twirl-accent-3,#1f7a52)", PAPER]];
const swing = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);
const bounce = (t: number) => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; };

type Look = { transform?: string; mask?: string; bx?: number; by?: number; soft?: number; origin?: string };
/** Where the leaving and the arriving scene are at time t (0-1). b is how fast the camera moves right now. */
function cut(kind: string, t: number, b: number, reach: number): [Look, Look] {
  const e = swing(t);
  switch (kind) {
    case "zoom": return [{ transform: `scale(${1 + e * 7})`, soft: b * 14, mask: `linear-gradient(rgba(0,0,0,${1 - Math.max(0, e * 1.6 - 0.6)}),rgba(0,0,0,${1 - Math.max(0, e * 1.6 - 0.6)}))` }, { transform: `scale(${0.25 + 0.75 * e})`, soft: b * 6 }];
    case "iris": return [{ transform: `scale(${1 + e * 0.25})` }, { transform: `scale(${1.5 - 0.5 * e})`, mask: `radial-gradient(circle, #000 ${Math.max(0, e * reach - 90)}px, transparent ${e * reach}px)` }];
    case "drop": { const d = bounce(Math.min(1, t * 1.05)); return [{ transform: `translateY(${e * 18}%) scale(${1 - e * 0.1})` }, { transform: `translateY(${(d - 1) * 100}%)`, by: t < 0.38 ? t * 60 : 0 }]; }
    case "spin": return [{ transform: `rotate(${e * 110}deg) scale(${1 + e * 1.6})`, soft: b * 16 }, { transform: `rotate(${(e - 1) * 110}deg) scale(${2.6 - 1.6 * e})`, soft: b * 16 }];
    case "fold": return [{ transform: `perspective(1200px) rotateX(${e * 90}deg)`, origin: "50% 0%" }, { transform: `perspective(1200px) rotateX(${(e - 1) * 90}deg)`, origin: "50% 100%" }];
    default: return [{ transform: `translateX(${-e * 100}%) skewX(${b * 5}deg)`, bx: b * 60 }, { transform: `translateX(${(1 - e) * 100}%) skewX(${b * 5}deg)`, bx: b * 60 }];
  }
}

/** A title sequence for your hero. Each line is a scene, and every cut is a camera move with real motion blur. */
export function SceneReel({ scenes = "Nothing sits still|Every cut has weight|Things become other things|Then it all lands|Now make yours", cuts = "whip,zoom,iris,drop,spin,fold", hold = 1.5, duration = 0.95, blur = 1, autoPlay = true, palette = COLORS, className = "" }: SceneReelProps) {
  const id = `reel${useId().replace(/\W/g, "")}`;
  const list = useMemo(() => scenes.split("|").map((s) => s.trim()).filter(Boolean), [scenes]);
  const moves = useMemo(() => cuts.split(",").map((s) => s.trim()).filter(Boolean), [cuts]);
  const root = useRef<HTMLElement>(null), out = useRef<HTMLDivElement>(null), into = useRef<HTMLDivElement>(null), gauss = useRef<SVGFEGaussianBlurElement>(null);
  const t = useMotionValue(1), seen = useInView(root, { amount: 0.4 }), reduced = useReducedMotion();
  const [n, setN] = useState(0), [playing, setPlaying] = useState(autoPlay);
  const back = n > 0 ? n - 1 : null, kind = moves.length ? moves[(n - 1 + moves.length) % moves.length] : "whip";

  useEffect(() => {
    if (!n || !out.current || !into.current) return;
    const reach = Math.hypot(root.current!.clientWidth, root.current!.clientHeight) / 2 + 90;
    const wear = (el: HTMLDivElement, l: Look) => {
      el.style.transform = l.transform ?? ""; el.style.transformOrigin = l.origin ?? "";
      el.style.maskImage = el.style.webkitMaskImage = l.mask ?? "";
      const dir = (l.bx ?? 0) + (l.by ?? 0) > 0.6;
      if (dir) gauss.current?.setAttribute("stdDeviation", `${l.bx ?? 0} ${l.by ?? 0}`);
      el.style.filter = dir ? `url(#${id})` : l.soft && l.soft > 0.4 ? `blur(${l.soft}px)` : "";
    };
    const paint = (v: number) => {
      const speed = v > 0 && v < 1 ? ((swing(Math.min(1, v + 0.01)) - swing(Math.max(0, v - 0.01))) / 0.1) * blur : 0;
      const [a, b] = reduced ? [{}, { mask: `linear-gradient(rgba(0,0,0,${v}),rgba(0,0,0,${v}))` }] : cut(kind, v, speed, reach);
      wear(out.current!, a); wear(into.current!, v >= 1 ? {} : b);
      out.current!.style.visibility = v >= 1 ? "hidden" : "";
    };
    t.set(0); paint(0);
    const off = t.on("change", paint), run = animate(t, 1, { duration: reduced ? 0.3 : duration, ease: "linear" });
    return () => { off(); run.stop(); };
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing || !seen || list.length < 2) return;
    const timer = setTimeout(() => setN((v) => v + 1), (hold + (n ? duration : 0)) * 1000);
    return () => clearTimeout(timer);
  }, [n, playing, seen, hold, duration, list.length]);

  const scene = (i: number) => {
    const [bg, fg] = palette[i % palette.length];
    return (
      <div className="absolute inset-0 grid place-items-center overflow-hidden p-8" style={{ background: bg, color: fg }}>
        <p className="max-w-[12ch] text-center text-6xl font-extrabold leading-[0.92] tracking-[-0.055em] md:text-8xl" style={{ animation: reduced ? undefined : `twirl-reel-drift ${hold + duration + 1}s linear both` }}>
          {list[i % list.length].split(/\s+/).map((w, k) => <span key={k}><span className="inline-block" style={{ animation: reduced ? undefined : `twirl-reel-word .75s ${(i ? duration * 0.42 : 0) + k * 0.065}s cubic-bezier(.2,1.2,.3,1) both` }}>{w}</span> </span>)}
        </p>
      </div>
    );
  };
  return (
    <section ref={root} aria-label={list.join(". ")} className={`relative isolate h-[480px] w-full overflow-hidden bg-[var(--twirl-ink,#1a1a1a)] ${className}`}>
      <svg aria-hidden className="absolute h-0 w-0"><filter id={id} x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur ref={gauss} stdDeviation="0" /></filter></svg>
      <style href="twirl-reel" precedence="default">{"@keyframes twirl-reel-word{from{transform:translateY(.55em) rotate(7deg) scale(.8);opacity:0}}@keyframes twirl-reel-drift{from{scale:.96}to{scale:1.07}}"}</style>
      <div aria-hidden className="absolute inset-0">
        {back !== null && <div key={back} ref={out} className="absolute inset-0 will-change-transform">{scene(back)}</div>}
        <div key={n} ref={into} className="absolute inset-0 will-change-transform">{scene(n)}</div>
      </div>
      <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center">
        <div className="flex items-center gap-1 rounded-full bg-[var(--twirl-ink,#1a1a1a)] p-1 text-[var(--twirl-paper,#f6f6f6)] ring-1 ring-white/20">
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor">{playing ? <path d="M5 4h5v16H5zM14 4h5v16h-5z" /> : <path d="M6 3v18L22 12z" />}</svg></button>
          <button type="button" aria-label="Next scene" onClick={() => setN((v) => v + 1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg></button>
        </div>
      </div>
    </section>
  );
}
