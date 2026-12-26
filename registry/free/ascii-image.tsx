"use client";
import { useEffect, useRef } from "react";

export type AsciiImageProps = {
  image?: string;
  /** Characters across. */
  columns?: number;
  /** Dark to bright. */
  charset?: string;
  /** Final character color. */
  color?: string;
  /** Scramble characters near the cursor. */
  interactive?: boolean;
  className?: string;
};

/** Turns a photo into characters that ripple in from the center, then settle into color. */
export function AsciiImage({ image = "/demo/07.webp", columns = 90, charset = " .:-=+*xX#%@0369B&", color = "#ff5a1f", interactive = true, className = "" }: AsciiImageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!;
    const img = new Image();
    img.crossOrigin = "anonymous"; // canvas reads pixels, so remote images need CORS
    img.src = image;
    let alive = true, raf = 0, start = 0, cols = 0, rows = 0, cell_ = 0, w = 0, h = 0, maxD = 0;
    let chars: string[] = [], alpha: number[] = [], dist: number[] = [];
    let settled: HTMLCanvasElement | null = null; // finished frame, so cursor scramble only redraws nearby cells
    const mouse = { x: -1e4, y: -1e4 };
    const fg = getComputedStyle(c).color;
    const DELAY = 0.018; // seconds per cell of distance from center
    function prep() {
      w = c.clientWidth; h = c.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2); c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = columns; cell_ = w / cols; rows = Math.ceil(h / cell_);
      const o = document.createElement("canvas"); o.width = cols; o.height = rows;
      const octx = o.getContext("2d")!;
      const s = Math.max(cols / img.width, rows / img.height);
      octx.drawImage(img, (cols - img.width * s) / 2, (rows - img.height * s) / 2, img.width * s, img.height * s);
      const px = octx.getImageData(0, 0, cols, rows).data;
      chars = []; alpha = []; dist = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const k = (y * cols + x) * 4, b = (px[k] * 0.299 + px[k + 1] * 0.587 + px[k + 2] * 0.114) / 255;
        chars.push(b < 0.1 ? "" : charset[Math.floor(b * (charset.length - 1))]);
        alpha.push(b < 0.1 ? 0 : 0.1 + b * 0.9);
        dist.push(Math.hypot(x - (cols - 1) / 2, y - (rows - 1) / 2));
      }
      maxD = Math.max(...dist);
      settled = null; start = 0;
      ctx.font = `${cell_ * 1.2}px "JetBrains Mono", ui-monospace, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    }
    const R = 70;
    function cell(i: number, t: number) {
      let ch = chars[i]; if (!ch) return;
      const shown = t - dist[i] * DELAY; if (shown < 0) return;
      const x = (i % cols) * cell_ + cell_ / 2, y = Math.floor(i / cols) * cell_ + cell_ / 2;
      if (interactive && Math.hypot(x - mouse.x, y - mouse.y) < R) ch = charset[1 + Math.floor(Math.random() * (charset.length - 1))];
      ctx.globalAlpha = alpha[i]; ctx.fillStyle = shown > 0.5 ? color : fg;
      ctx.fillText(ch, x, y);
    }
    function draw(now: number) {
      raf = 0;
      if (settled) {
        // Fast path: blit the finished frame, then redraw only the cells under the cursor.
        ctx.clearRect(0, 0, w, h); ctx.drawImage(settled, 0, 0, w, h);
        const c0 = Math.max(0, Math.floor((mouse.x - R) / cell_)), c1 = Math.min(cols - 1, Math.floor((mouse.x + R) / cell_));
        const r0 = Math.max(0, Math.floor((mouse.y - R) / cell_)), r1 = Math.min(rows - 1, Math.floor((mouse.y + R) / cell_));
        if (c0 <= c1 && r0 <= r1) {
          ctx.clearRect(c0 * cell_, r0 * cell_, (c1 - c0 + 1) * cell_, (r1 - r0 + 1) * cell_);
          for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) cell(y * cols + x, 1e9);
        }
        ctx.globalAlpha = 1;
        return;
      }
      if (!start) start = now;
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < chars.length; i++) cell(i, t);
      ctx.globalAlpha = 1;
      if (t < maxD * DELAY + 0.6) { ask(); return; }
      // Reveal done: snapshot it (without cursor scramble) for the fast path.
      const mx = mouse.x; mouse.x = -1e4;
      ctx.clearRect(0, 0, w, h); for (let i = 0; i < chars.length; i++) cell(i, 1e9); ctx.globalAlpha = 1;
      mouse.x = mx;
      settled = document.createElement("canvas"); settled.width = c.width; settled.height = c.height;
      settled.getContext("2d")!.drawImage(c, 0, 0);
      ask();
    }
    const ask = () => { if (alive && !raf) raf = requestAnimationFrame(draw); };
    img.onload = () => { if (!alive) return; prep(); ask(); };
    const ro = new ResizeObserver(() => { if (img.complete && img.naturalWidth) { prep(); ask(); } }); ro.observe(c);
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (interactive) ask(); };
    const lv = () => { mouse.x = mouse.y = -1e4; ask(); };
    c.addEventListener("pointermove", mv); c.addEventListener("pointerleave", lv);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); c.removeEventListener("pointermove", mv); c.removeEventListener("pointerleave", lv); };
  }, [image, columns, charset, color, interactive]);
  return (
    <section className={`relative h-[560px] w-full overflow-hidden bg-[var(--twirl-ink,#111)] ${className}`}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full text-[var(--twirl-paper,#f6f6f6)]" role="img" aria-label="ASCII rendering of a photo" />
    </section>
  );
}
