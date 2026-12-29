"use client";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, type RefObject } from "react";

export type ZoomThroughProps = {
  text?: string;
  /** The letter to fly through. It needs a closed hole: a, b, d, e, g, o, p, q, 0, 4, 6, 8, 9. */
  letter?: string;
  /** Scroll length in screens. */
  length?: number;
  background?: string;
  color?: string;
  src?: string;
  /** The scene on the other side. */
  children?: React.ReactNode;
  container?: RefObject<HTMLElement | null>;
  className?: string;
};

const HOLES = /[oO0QDbdpqeagPRAB4689@&]/, M = 700;

/** Scroll flies the camera through the hole in a letter and out into the next scene. */
export function ZoomThrough({ text = "Look closer", letter = "o", length = 3.2, background = "var(--twirl-accent,#ff5a1f)", color = "var(--twirl-ink,#1a1a1a)", src = "/demo/13.webp", children, container, className = "" }: ZoomThroughProps) {
  const track = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), back = useRef<HTMLSpanElement>(null), draw = useRef<(p: number) => void>(() => {});
  const { scrollYProgress } = useScroll({ target: track, container, offset: ["start start", "end end"] });
  const reduced = useReducedMotion();
  const scale = useTransform(scrollYProgress, [0, 0.85], reduced ? [1, 1] : [1.5, 1]);
  const shown = useTransform(scrollYProgress, [0.68, 0.85], [0, 1]), rise = useTransform(scrollYProgress, [0.68, 0.9], reduced ? [0, 0] : [60, 0]);

  useEffect(() => {
    const el = stage.current!, c = canvas.current!, g = c.getContext("2d")!;
    const hole = document.createElement("canvas"); hole.width = hole.height = M;
    let W = 0, H = 0, dpr = 1, size = 0, left = 0, base = 0, fg = "", bg = "", family = "", box = { x: 0, y: 0, w: 1, h: 1 }, found = false;
    const at = Math.max(0, text.includes(letter) ? text.indexOf(letter) : text.search(HOLES));
    const font = (s: number) => `800 ${s}px ${family}`, F = M * 0.62, BX = M * 0.18, BY = M * 0.7;

    // Flood the letter from outside. What stays dry and has no ink is the hole.
    const cut = () => {
      const h = hole.getContext("2d", { willReadFrequently: true })!;
      h.clearRect(0, 0, M, M); h.globalCompositeOperation = "source-over"; h.font = font(F); h.fillStyle = "#000"; h.fillText(text[at], BX, BY);
      const img = h.getImageData(0, 0, M, M), d = img.data, wet = new Uint8Array(M * M), todo = [0]; wet[0] = 1;
      while (todo.length) {
        const i = todo.pop()!, x = i % M;
        for (const n of [x > 0 ? i - 1 : -1, x < M - 1 ? i + 1 : -1, i - M, i + M]) if (n >= 0 && n < M * M && !wet[n] && d[n * 4 + 3] < 90) { wet[n] = 1; todo.push(n); }
      }
      let x0 = M, y0 = M, x1 = 0, y1 = 0; found = false;
      for (let i = 0; i < M * M; i++) {
        const dry = !wet[i] && d[i * 4 + 3] < 90; d[i * 4 + 3] = dry ? 255 : 0;
        if (dry) { found = true; const x = i % M, y = (i / M) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      h.putImageData(img, 0, 0);
      box = found ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 } : { x: BX + F * 0.3, y: BY - F * 0.3, w: F * 0.3, h: F * 0.3 };
    };
    const layout = () => {
      dpr = Math.min(devicePixelRatio, 2); W = el.clientWidth; H = el.clientHeight; c.width = W * dpr; c.height = H * dpr;
      const css = getComputedStyle(c); family = css.fontFamily; fg = css.color; bg = getComputedStyle(back.current!).color;
      g.font = font(100); g.letterSpacing = "-5px";
      size = Math.min((W * 0.86) / (g.measureText(text).width / 100), H * 0.5);
      g.font = font(size); g.letterSpacing = `${-size * 0.05}px`;
      left = (W - g.measureText(text).width) / 2; base = H / 2 + size * 0.34;
      cut(); draw.current(scrollYProgress.get());
    };
    draw.current = (progress) => {
      if (!W) return;
      const p = Math.min(1, progress / 0.72), k = size / F;
      // Hole centre on screen before the zoom.
      g.setTransform(1, 0, 0, 1, 0, 0); g.font = font(size); g.letterSpacing = `${-size * 0.05}px`;
      const letterX = left + g.measureText(text.slice(0, at)).width, hx = letterX + (box.x - BX) * k, hy = base + (box.y - BY) * k;
      const end = (Math.hypot(W, H) * 1.35) / (Math.min(box.w, box.h) * k), z = reduced ? 1 : end ** (p * p * (3 - 2 * p));
      const m = Math.min(1, p * 1.9), e = reduced ? 0 : m * m * (3 - 2 * m), cx = hx + (W / 2 - hx) * e, cy = hy + (H / 2 - hy) * e;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
      if (p >= 1) return;
      if (reduced) g.globalAlpha = 1 - p;
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      if (found) {
        // A slightly larger hole, then the letter on top, so the edge is always the letter's own.
        const s = k * z, grow = 1.03, side = M * s * grow;
        g.globalCompositeOperation = "destination-out"; g.drawImage(hole, cx - box.x * s * grow, cy - box.y * s * grow, side, side); g.globalCompositeOperation = "source-over";
      }
      g.fillStyle = fg; g.font = font(size * z); g.letterSpacing = `${-size * 0.05 * z}px`;
      g.fillText(text, cx - (hx - left) * z, cy - (hy - base) * z);
    };
    const ro = new ResizeObserver(layout), theme = new MutationObserver(layout);
    ro.observe(el); theme.observe(document.documentElement, { attributeFilter: ["class", "data-theme", "style"] });
    document.fonts.ready.then(layout);
    return () => { ro.disconnect(); theme.disconnect(); draw.current = () => {}; };
  }, [text, letter, background, color, reduced, scrollYProgress]);
  useMotionValueEvent(scrollYProgress, "change", (p) => draw.current(p));

  return (
    <section ref={track} className={`relative w-full ${className}`} style={{ height: container ? length * 520 : `${length * 100}vh` }}>
      <div ref={stage} className={`sticky top-0 w-full overflow-hidden ${container ? "h-[520px] max-h-screen" : "h-screen"}`}>
        <motion.div className="absolute inset-0" style={{ scale }}>{children ?? <img src={src} alt="" className="h-full w-full object-cover" />}</motion.div>
        {!children && <motion.p className="absolute inset-x-0 bottom-0 p-8 text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] text-[var(--twirl-paper,#f6f6f6)] [text-shadow:0_2px_30px_rgba(0,0,0,.5)] md:p-12 md:text-8xl" style={{ opacity: shown, y: rise }}>There it is.</motion.p>}
        <canvas ref={canvas} role="img" aria-label={text} className="pointer-events-none absolute inset-0 h-full w-full" style={{ color }} />
        <span ref={back} hidden style={{ color: background }} />
      </div>
    </section>
  );
}
