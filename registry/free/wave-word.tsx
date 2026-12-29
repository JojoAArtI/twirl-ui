"use client";
import { useEffect, useMemo, useRef } from "react";

export type WaveWordProps = {
  /** Words to say, split with |. */
  words?: string;
  /** Number of sound bars. */
  bars?: number;
  /** Seconds of sound before each word. */
  wave?: number;
  /** Seconds each word stays. */
  hold?: number;
  /** Color of the sound. The word uses the text color. */
  color?: string;
  className?: string;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A voice recording whose bars grow into the word being said. Point at the word and it turns back into sound. */
export function WaveWord({ words = "Listen|Louder|Twirl", bars = 110, wave = 1.4, hold = 1.8, color = "var(--twirl-accent,#ff5a1f)", className = "" }: WaveWordProps) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), probe = useRef<HTMLSpanElement>(null);
  const list = useMemo(() => words.split("|").map((w) => w.trim()).filter(Boolean), [words]);

  useEffect(() => {
    const el = box.current!, c = canvas.current!, g = c.getContext("2d")!;
    const ink = document.createElement("canvas"), ig = ink.getContext("2d", { willReadFrequently: true })!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, clock = still ? 1e6 : 0, i = 0, fg = "", tone = "", px = 0, near = 0, over = 0;
    let runs: [number, number][][] = [];

    // Draw the word once, then note where each bar crosses ink.
    const load = () => {
      if (!W || !list.length) return;
      const css = getComputedStyle(c);
      fg = css.color; tone = getComputedStyle(probe.current!).color;
      ink.width = c.width; ink.height = c.height;
      const font = (s: number) => `800 ${s}px ${css.fontFamily}`;
      ig.font = font(100);
      const size = Math.min((W * 0.9) / (ig.measureText(list[i]).width / 100), H * 0.8);
      ig.scale(dpr, dpr); ig.font = font(size); ig.fillStyle = fg; ig.textAlign = "center"; ig.textBaseline = "alphabetic";
      const m = ig.measureText(list[i]);
      ig.fillText(list[i], W / 2, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const { data } = ig.getImageData(0, 0, ink.width, ink.height);
      runs = Array.from({ length: bars }, (_, b) => {
        const x = Math.floor(((b + 0.5) / bars) * ink.width), out: [number, number][] = [];
        let from = -1;
        for (let y = 0; y <= ink.height; y++) {
          const on = y < ink.height && data[(y * ink.width + x) * 4 + 3] > 120;
          if (on && from < 0) from = y;
          if (!on && from >= 0) { out.push([from / dpr, y / dpr]); from = -1; }
        }
        return out;
      });
    };
    const size = () => {
      dpr = Math.min(devicePixelRatio, 2); W = el.clientWidth; H = el.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      load();
      if (still) frame(0);
    };

    const IN = 0.95, OUT = 0.6, total = wave + IN + hold + OUT;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (!still) {
        clock += dt;
        if (clock > total) { clock -= total; i = (i + 1) % list.length; load(); }
      }
      near += (over - near) * 0.12;
      const m = still ? 1 : clock < wave ? 0 : clock < wave + IN ? (clock - wave) / IN : clock < wave + IN + hold ? 1 : 1 - (clock - wave - IN - hold) / OUT;
      const cw = W / bars, T = now / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (let b = 0; b < bars; b++) {
        const x = (b + 0.5) * cw, u = b / bars;
        let k = ease(clamp(m * 1.7 - u * 0.7));
        k *= 1 - near * 0.96 * Math.exp(-(((x - px) / (W * 0.09)) ** 2));
        const voice = Math.abs(Math.sin(b * 0.93 + T * 2.1) * 0.6 + Math.sin(b * 0.37 - T * 3.3) * 0.4) * (0.35 + 0.65 * Math.abs(Math.sin(u * 9 + T * 1.3)));
        const half = Math.max(H * 0.3 * voice * Math.sin(Math.PI * clamp(u * 1.04 - 0.02)) ** 0.6, 2);
        const bw = mix(cw * 0.5, cw + 0.6, clamp((k - 0.6) / 0.35)), solid = clamp((k - 0.84) / 0.16);
        const parts: [number, number][] = runs[b]?.length ? runs[b] : [[H / 2, H / 2]];
        parts.forEach(([a, z], n) => {
          // The bar is cut into as many pieces as the letter has strokes here.
          const y0 = mix(H / 2 - half + (2 * half * n) / parts.length, a, k), y1 = mix(H / 2 - half + (2 * half * (n + 1)) / parts.length, z, k);
          if (y1 - y0 < 0.3) return;
          for (const [fill, alpha] of [[fg, 1 - solid], [tone, (1 - k) * (1 - solid)]] as const) {
            if (alpha < 0.01) continue;
            g.globalAlpha = alpha; g.fillStyle = fill;
            g.beginPath(); g.roundRect(x - bw / 2, y0, bw, y1 - y0, Math.min(bw / 2, (y1 - y0) / 2) * (1 - k)); g.fill();
          }
        });
        if (solid > 0.01) {
          const s = Math.round(b * cw * dpr), e = Math.round((b + 1) * cw * dpr);
          g.globalAlpha = solid;
          g.drawImage(ink, s, 0, e - s, ink.height, s / dpr, 0, (e - s) / dpr, H);
        }
      }
      g.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => { px = e.clientX - el.getBoundingClientRect().left; over = 1; };
    const leave = () => { over = 0; };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting && !still) { last = performance.now(); raf = requestAnimationFrame(frame); } });
    const ro = new ResizeObserver(size), theme = new MutationObserver(size);
    ro.observe(el); io.observe(el); theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] });
    document.fonts.ready.then(size);
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); theme.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [list, bars, wave, hold, color]);

  return (
    <div ref={box} role="img" aria-label={list.join(", ")} className={`relative h-[260px] w-full max-w-4xl text-[var(--twirl-fg,#1a1a1a)] ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <span ref={probe} hidden style={{ color }} />
    </div>
  );
}
