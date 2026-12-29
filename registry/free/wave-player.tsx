"use client";
import { motion, useAnimationFrame, useMotionValue, useTransform } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

export type WavePlayerProps = {
  /** Audio file. Without one it plays silently for `duration`. */
  src?: string;
  title?: string;
  note?: string;
  /** Loudness per bar, 0-1. Made up from the title when missing. */
  peaks?: number[];
  bars?: number;
  /** Seconds, used until the file reports its own length. */
  duration?: number;
  autoPlay?: boolean;
  color?: string;
  onEnded?: () => void;
  className?: string;
};

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** Speech-like shape that is always the same for one title. */
function speech(n: number, seed: string) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 233280, 7);
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let level = 0.3, goal = 0.7;
  return Array.from({ length: n }, () => { if (r() < 0.16) goal = r() < 0.3 ? 0.08 : 0.35 + r() * 0.65; level += (goal - level) * 0.45; return Math.max(0.07, level * (0.45 + r() * 0.55)); });
}

/** A voice note you can play, scrub and speed up. The bars jump as the playhead passes. */
export function WavePlayer({ src, title = "Idea at 2 am", note = "Voice note", peaks, bars = 64, duration = 14, autoPlay = false, color = "var(--twirl-accent,#ff5a1f)", onEnded, className = "" }: WavePlayerProps) {
  const heights = useMemo(() => {
    if (!peaks) return speech(bars, title);
    return Array.from({ length: bars }, (_, i) => peaks[Math.floor((i / bars) * peaks.length)] ?? 0.1);
  }, [peaks, bars, title]);
  const audio = useRef<HTMLAudioElement>(null), strip = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(autoPlay && !src), [rate, setRate] = useState(1), [length, setLength] = useState(duration), [sec, setSec] = useState(0);
  const pos = useMotionValue(0), clip = useTransform(pos, (v) => `inset(-20% ${100 - (v / length) * 100}% -20% 0)`);
  const scrubbing = useRef(false), kick = useRef<number[]>([]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate]);
  useEffect(() => { if (!src) setLength(duration); }, [src, duration]);

  const seek = (s: number) => { const v = Math.min(length, Math.max(0, s)); pos.set(v); setSec(Math.floor(v)); if (audio.current) audio.current.currentTime = v; };
  const toggle = async () => {
    if (pos.get() >= length - 0.05) seek(0);
    if (!audio.current) { setPlaying((p) => !p); return; }
    if (playing) audio.current.pause();
    else await audio.current.play().catch(() => setPlaying(false)); // blocked or missing file
  };
  useAnimationFrame((_, dt) => {
    if (playing && !scrubbing.current) {
      const v = audio.current ? audio.current.currentTime : pos.get() + (dt / 1000) * rate;
      pos.set(Math.min(v, length));
      if (Math.floor(v) !== sec) setSec(Math.floor(Math.min(v, length)));
      if (!audio.current && v >= length) { setPlaying(false); onEnded?.(); }
    }
    // Every bar near the playhead gets a push, then falls back.
    const at = (pos.get() / length) * bars, live = playing || scrubbing.current;
    for (const layer of row.current?.children ?? []) for (let i = 0; i < bars; i++) {
      const el = layer.children[i] as HTMLElement | undefined, k = kick.current;
      if (!el) continue;
      if (layer === row.current!.children[0]) k[i] = (k[i] ?? 0) + ((live ? Math.exp(-(((i - at) / 2.6) ** 2)) * (0.7 + 0.3 * Math.sin(performance.now() / 55 + i)) : 0) - (k[i] ?? 0)) * 0.22;
      el.style.transform = k[i] > 0.01 ? `scaleY(${1 + k[i] * 0.75})` : "";
    }
  });
  const point = (e: React.PointerEvent) => { const b = strip.current!.getBoundingClientRect(); seek(((e.clientX - b.left) / b.width) * length); };
  const layer = (paint: string) => heights.map((h, i) => <i key={i} className="min-w-px flex-1 rounded-full" style={{ height: `${h * 78}%`, background: paint }} />);

  return (
    <div className={`flex w-full max-w-xl items-center gap-4 rounded-[28px] bg-[var(--twirl-ink,#1a1a1a)] p-4 text-[var(--twirl-paper,#f6f6f6)] ring-1 ring-white/10 sm:gap-5 ${className}`}>
      {src && <audio ref={audio} src={src} preload="metadata" onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setLength(e.currentTarget.duration); }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); onEnded?.(); }} />}
      <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={toggle} className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-[var(--twirl-ink,#1a1a1a)] transition-transform active:scale-90" style={{ background: color }}>
        <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <motion.path initial={false} animate={{ d: playing ? "M6 5L10 5L10 19L6 19Z" : "M8 5L13.5 8.5L13.5 15.5L8 19Z" }} transition={{ duration: 0.22 }} />
          <motion.path initial={false} animate={{ d: playing ? "M14 5L18 5L18 19L14 19Z" : "M13.5 8.5L19 12L19 12L13.5 15.5Z" }} transition={{ duration: 0.22 }} />
        </svg>
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3"><p className="truncate font-bold tracking-[-0.02em]">{title} <span className="ml-1 text-sm font-normal opacity-60">{note}</span></p><p className="shrink-0 text-sm tabular-nums opacity-80">{time(sec)} / {time(length)}</p></div>
        <div
          ref={strip} role="slider" tabIndex={0} aria-label={`Position in ${title}`} aria-valuemin={0} aria-valuemax={Math.round(length)} aria-valuenow={sec} aria-valuetext={`${time(sec)} of ${time(length)}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scrubbing.current = true; point(e); }} onPointerMove={(e) => { if (scrubbing.current) point(e); }} onPointerUp={() => { scrubbing.current = false; }} onPointerCancel={() => { scrubbing.current = false; }}
          onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -1e6, End: 1e6 }[e.key]; if (d) { e.preventDefault(); seek(pos.get() + d); } }}
          className="mt-1 h-14 cursor-pointer touch-none rounded-lg"
        >
          <div ref={row} aria-hidden className="relative h-full">
            <div className="absolute inset-0 flex items-center gap-[2px]">{layer("color-mix(in oklab, currentColor 34%, transparent)")}</div>
            <motion.div className="absolute inset-0 flex items-center gap-[2px]" style={{ clipPath: clip }}>{layer(color)}</motion.div>
          </div>
        </div>
      </div>
      <button type="button" aria-label={`Speed ${rate}x`} onClick={() => setRate((r) => (r === 1 ? 1.5 : r === 1.5 ? 2 : 1))} className="hidden h-10 w-14 shrink-0 rounded-full bg-white/10 text-sm font-bold transition hover:bg-white/20 sm:block">{rate}x</button>
    </div>
  );
}
