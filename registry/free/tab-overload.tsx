"use client";

import { useId } from "react";

/*
 * Tab Overload – a small card illustration, in a single self-contained file.
 * Three overlapping browser windows; the front one is active with colored dots, an outline and a glow.
 * Hover a window behind it and the highlight moves over to that one.
 * The artwork is drawn on a 360 × 240 viewBox and fades out towards the right and bottom edge.
 */

export type TabOverloadProps = {
  className?: string;
  /** Accessible description of the scene */
  label?: string;
};

/** Offsets of the three windows (top-left corner of each frame) */
const windows = [
  { n: 1, x: 30, y: 68 },
  { n: 2, x: 125, y: 56 },
  { n: 3, x: 220, y: 44 },
] as const;

export function TabOverload({
  className,
  label = "Three overlapping browser windows full of placeholder content",
}: TabOverloadProps) {
  const id = "twirl-to" + useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <div className={["twirl-to", className].filter(Boolean).join(" ")} role="img" aria-label={label}>
      {/* React 19 hoists this into <head> once, no matter how many instances render */}
      <style href="twirl-tab-overload" precedence="default">
        {css}
      </style>
      <svg className="twirl-to-art" viewBox="0 0 360 240" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-blob-h`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFB89E" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#C8A8E5" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#A8B5FF" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id={`${id}-blob-v`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#FF6B5C" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#FFB89E" stopOpacity="0.3" />
          </linearGradient>
          <filter id={`${id}-blur`} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <linearGradient id={`${id}-stroke`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#B5C0FF" />
            <stop offset="40%" stopColor="#D5BBEF" />
            <stop offset="75%" stopColor="#FFC5AB" />
            <stop offset="100%" stopColor="#FFB5BC" />
          </linearGradient>
        </defs>

        {/* Each window: glow → frame → content; the next window covers any overflow */}
        {windows.map(({ n, x, y }) => (
          <g key={n}>
            <g className={`twirl-to-blobs twirl-to-blobs-${n}`}>
              <ellipse
                cx={x + 70}
                cy={y + 8}
                rx="90"
                ry="14"
                fill={`url(#${id}-blob-h)`}
                filter={`url(#${id}-blur)`}
              />
              <ellipse
                cx={x + 8}
                cy={y + 96}
                rx="14"
                ry="90"
                fill={`url(#${id}-blob-v)`}
                filter={`url(#${id}-blur)`}
              />
            </g>
            <g className={`twirl-to-tab twirl-to-tab-${n}`} transform={`translate(${x} ${y})`}>
              {/* Outer gray frame, reaching well past the edges */}
              <rect className="twirl-to-frame" width="380" height="300" rx="6" fill="#F4F5F7" stroke="#E4E7EC" strokeWidth="0.7" />
              <circle className="twirl-to-dot" cx="14" cy="14" r="3" fill="#CCCCCC" />
              <circle className="twirl-to-dot" cx="24" cy="14" r="3" fill="#CCCCCC" />
              <circle className="twirl-to-dot" cx="34" cy="14" r="3" fill="#CCCCCC" />
              <rect className="twirl-to-page" x="4" y="24" width="372" height="272" rx="5" fill="#FFFFFF" stroke="#E4E7EC" strokeWidth="0.7" />
            </g>
            <g className={`twirl-to-content twirl-to-content-${n}`} transform={`translate(${x} ${y})`}>
              <rect className="twirl-to-bar" x="12" y="36" width="30" height="30" rx="4" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="52" y="38" width="100" height="6" rx="2" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="52" y="46" width="100" height="6" rx="2" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="52" y="54" width="35" height="6" rx="2" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="12" y="72" width="140" height="6" rx="2" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="12" y="80" width="140" height="6" rx="2" fill="#EFF1F4" />
              <rect className="twirl-to-bar" x="12" y="88" width="55" height="6" rx="2" fill="#EFF1F4" />
            </g>
          </g>
        ))}

        {/* Active-window decoration (colored dots + outline), shown on one window at a time */}
        {windows.map(({ n, x, y }) => (
          <g key={n} className={`twirl-to-front twirl-to-front-${n}`}>
            <circle cx={x + 14} cy={y + 14} r="3" fill="#FF6B5C" />
            <circle cx={x + 24} cy={y + 14} r="3" fill="#FFB89E" />
            <circle cx={x + 34} cy={y + 14} r="3" fill="#A8B5FF" />
            <path
              d={`M ${x} 240 L ${x} ${y + 6} A 6 6 0 0 1 ${x + 6} ${y} L ${n === 3 ? 360 : x + 95} ${y}`}
              fill="none"
              stroke={`url(#${id}-stroke)`}
              strokeWidth="0.8"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ---------- Styles ---------- */

const css = /* css */ `
.twirl-to {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  /* Fade out towards the right and bottom edge */
  -webkit-mask-image:
    linear-gradient(to right, #000 70%, transparent 100%),
    linear-gradient(to bottom, #000 70%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(to right, #000 70%, transparent 100%),
    linear-gradient(to bottom, #000 70%, transparent 100%);
  mask-composite: intersect;
}
.twirl-to-art {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

/* Placeholder blocks shimmer softly */
.twirl-to-bar { animation: twirl-to-shimmer 2.4s ease-in-out infinite; }
@keyframes twirl-to-shimmer {
  0%, 100% { fill: #EFF1F4; }
  50% { fill: #DDE1E5; }
}

/* The highlight follows the hovered window; the front window is active by default */
.twirl-to-blobs,
.twirl-to-front {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}
.twirl-to-content {
  opacity: 0.2;
  pointer-events: none;
  transition: opacity 0.3s ease;
}
.twirl-to-blobs-3,
.twirl-to-front-3,
.twirl-to-content-3 { opacity: 1; }

.twirl-to-art:has(.twirl-to-tab-1:hover) .twirl-to-blobs-1,
.twirl-to-art:has(.twirl-to-tab-1:hover) .twirl-to-front-1,
.twirl-to-art:has(.twirl-to-tab-1:hover) .twirl-to-content-1,
.twirl-to-art:has(.twirl-to-tab-2:hover) .twirl-to-blobs-2,
.twirl-to-art:has(.twirl-to-tab-2:hover) .twirl-to-front-2,
.twirl-to-art:has(.twirl-to-tab-2:hover) .twirl-to-content-2 { opacity: 1; }

.twirl-to-art:has(.twirl-to-tab-1:hover, .twirl-to-tab-2:hover) .twirl-to-blobs-3,
.twirl-to-art:has(.twirl-to-tab-1:hover, .twirl-to-tab-2:hover) .twirl-to-front-3 { opacity: 0; }
.twirl-to-art:has(.twirl-to-tab-1:hover, .twirl-to-tab-2:hover) .twirl-to-content-3 { opacity: 0.2; }

@media (prefers-reduced-motion: reduce) {
  .twirl-to-bar { animation: none; }
  .twirl-to-blobs, .twirl-to-front, .twirl-to-content { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .twirl-to-frame { fill: #1b1b1d; stroke: rgba(255, 255, 255, 0.1); }
:where(.dark, [data-theme="dark"]) .twirl-to-dot { fill: #3a3a3f; }
:where(.dark, [data-theme="dark"]) .twirl-to-page { fill: #232326; stroke: rgba(255, 255, 255, 0.08); }
:where(.dark, [data-theme="dark"]) .twirl-to-bar { fill: #2e2e32; }
@media (prefers-reduced-motion: no-preference) {
  :where(.dark, [data-theme="dark"]) .twirl-to-bar { animation-name: twirl-to-shimmer-dark; }
}
@keyframes twirl-to-shimmer-dark {
  0%, 100% { fill: #2e2e32; }
  50% { fill: #3a3a3f; }
}
`;
