# Twirl UI

129 animated React components: liquid type, WebGL ink, preloaders, galleries, scroll scenes, interface pieces and AI agent UI.
Copy and paste them, install them with `npx`, or hand an AI tool a ready-made prompt.

Built with React, Tailwind CSS and [Motion](https://motion.dev). Every component is a single file you own.

## Install

```bash
npx twirl-ui@latest init                 # adds styles/twirl.css (theme tokens + keyframes)
npx twirl-ui@latest add hello-loader     # adds components/twirl/hello-loader.tsx
npx twirl-ui@latest list                 # everything available
```

Already use shadcn? Free components work with its CLI too:

```bash
npx shadcn@latest add https://twirlui.vercel.app/r/hello-loader.json
```

Then import the theme once in your global CSS:

```css
@import "./styles/twirl.css";
```

## Theming

Every component reads the same CSS variables, with fallbacks built in. Change these and the whole kit follows:

```css
:root {
  --twirl-bg: #f6f6f6;      /* page */
  --twirl-surface: #ebebeb;
  --twirl-fg: #1a1a1a;      /* ink */
  --twirl-muted: #666666;
  --twirl-ink: #1a1a1a;     /* always dark */
  --twirl-paper: #f6f6f6;   /* always light */
  --twirl-accent: #ff5a1f;
  --twirl-accent-2: #2440ff;
  --twirl-accent-3: #1f7a52;
  --twirl-radius: 16px;
}
```

Build your own palette on real components in the [theme studio](https://twirlui.vercel.app/theme). It checks contrast and gives you the CSS.

Light by default. Add `class="dark"` to `<html>` for the dark palette.

Demo images load from the docs site so every component works right after install. Pass your own through the `images` / `src` props before you ship.

## AI editors

Add the registry to `components.json` once. The shadcn CLI, its MCP server and any agent that uses them can then search and install the free components by name:

```json
{
  "registries": {
    "@twirl": "https://twirlui.vercel.app/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest search @twirl -q "button"
npx shadcn@latest add @twirl/hold-button
npx shadcn@latest mcp init --client claude
```

[llms.txt](https://twirlui.vercel.app/llms.txt) lists every component with its install command and main props.

## Accessibility

CSS animations already respect `prefers-reduced-motion`. For the Motion-driven ones, wrap your app once:

```tsx
import { MotionConfig } from "motion/react";

<MotionConfig reducedMotion="user">
  <App />
</MotionConfig>
```

The theme also ships a visible `:focus-visible` ring in your accent color.

## Components

| Component | Category | Tier |
| --- | --- | --- |
| Counter Loader | Intros | Pro |
| Curtain Preloader | Intros | Pro |
| Hello Loader | Intros | Free |
| Name Collapse | Intros | Pro |
| Capsule Loader | Intros | Free |
| Grid Dive | Intros | Pro |
| Mosaic Burst | Intros | Pro |
| Zoom Frame Intro | Intros | Pro |
| Split Logo Reveal | Intros | Pro |
| Hero Expand Intro | Intros | Pro |
| Spoke Loader | Intros | Free |
| ASCII Image | Heroes | Free |
| Ink Hero | Heroes | Free |
| Scene Reel | Heroes | Free |
| Word Window | Text | Free |
| Photo Stack Word | Text | Pro |
| Echo Type | Text | Free |
| Inline Image Text | Text | Pro |
| Velocity Marquee | Text | Pro |
| Text Reveal | Text | Free |
| Count Up | Text | Free |
| Odometer | Text | Free |
| Type Cycle | Text | Free |
| Proximity Type | Text | Pro |
| Block Reveal Text | Text | Free |
| Number Ticker | Text | Free |
| Blur Text Reveal | Text | Free |
| Gooey Text | Text | Free |
| Typo Text | Text | Free |
| Wave Word | Text | Free |
| Whip Text | Text | Free |
| Morph Glyph | Text | Free |
| Hand Write | Text | Free |
| Ring Write | Text | Free |
| Marker Text | Text | Free |
| Gravity Text | Text | Free |
| Flap Board | Text | Free |
| Folder Fan | Galleries | Pro |
| Image Ring | Galleries | Pro |
| Ribbon Carousel | Galleries | Pro |
| Card Fan | Galleries | Free |
| Accordion Gallery | Galleries | Free |
| Drag Gallery | Galleries | Pro |
| Index Grid | Galleries | Pro |
| Parallax Columns | Galleries | Free |
| Image Compare | Galleries | Free |
| Page Flip Book | Galleries | Pro |
| Desk Modes | Galleries | Pro |
| Card Slider | Sliders | Pro |
| Marquee | Sliders | Free |
| Depth Slider | Sliders | Pro |
| Swipe Deck | Sliders | Free |
| Image Trail | Hover | Pro |
| Custom Cursor | Hover | Free |
| Hover Reveal List | Hover | Pro |
| Cursor Reveal | Hover | Pro |
| Sticker Trail | Hover | Free |
| Side Folder | Hover | Free |
| Aperture Reveal | Hover | Free |
| Motion Smear | Hover | Free |
| Liquid Image | Hover | Free |
| Lens Image | Hover | Free |
| Spin Badge | Hover | Free |
| Spotlight Card | Cards | Free |
| Tilt Card | Cards | Pro |
| Paper Fold | Cards | Pro |
| Testimonial Wall | Cards | Free |
| Team Invite | Cards | Free |
| Logo Cluster | Cards | Free |
| Ghosted Chat | Cards | Free |
| Flip Coin | Cards | Free |
| Morph Card | Cards | Free |
| Drag Bento | Cards | Free |
| Avatar Stack | Cards | Free |
| Roll Link | Buttons | Free |
| Fill Button | Buttons | Free |
| Magnetic Button | Buttons | Free |
| Shimmer Button | Buttons | Free |
| Hold Button | Buttons | Free |
| Splat Button | Buttons | Free |
| Status Button | Buttons | Free |
| Pinned Panels | Scroll | Pro |
| Horizontal Scroll | Scroll | Pro |
| Scroll Stack | Scroll | Pro |
| Clip Reveal Image | Scroll | Free |
| Scroll Highlight Text | Scroll | Free |
| Orbit Cards | Scroll | Pro |
| Logo Marquee | Scroll | Free |
| Ink Drip | Scroll | Free |
| Zoom Through | Scroll | Free |
| Pill Nav | Interface | Free |
| Toast Stack | Interface | Pro |
| Flip Countdown | Interface | Pro |
| Dock | Interface | Pro |
| Progress Tracker | Interface | Free |
| Notification Stack | Interface | Free |
| Reaction Bar | Interface | Free |
| Segmented Control | Interface | Free |
| Proximity Finder | Interface | Free |
| Trail Clock | Interface | Free |
| Unfold Window | Interface | Free |
| Wave Player | Interface | Free |
| Select Toolbar | Interface | Free |
| Viewfinder | Interface | Free |
| Theme Toggle | Interface | Free |
| Code Input | Interface | Free |
| Elastic Slider | Interface | Free |
| Scrub Chart | Interface | Free |
| Menu Overlay | Navigation | Pro |
| Curtain Transition | Navigation | Pro |
| Push Menu | Navigation | Pro |
| Iris Stage | Navigation | Free |
| Morph Menu | Navigation | Free |
| Gooey Tabs | Navigation | Free |
| Section Rail | Navigation | Free |
| Dot Field | Backgrounds | Free |
| Ink Flow | Backgrounds | Free |
| Dither Field | Backgrounds | Free |
| Contour Map | Backgrounds | Free |
| Ink Blobs | Backgrounds | Free |
| Pixel Ripple | Backgrounds | Free |
| Thinking Loader | AI | Free |
| Shimmer Loader | AI | Free |
| Model Wheel | AI | Free |
| Agent Team | AI | Free |
| Bubble Chat | AI | Free |
| Prompt Box | AI | Free |
| Stream Text | AI | Free |
| Voice Orb | AI | Free |

Each one has live controls, a phone preview, a code view, a usage snippet that updates as you tweak, a link that remembers your settings, and a **Copy prompt** button on the [docs site](https://twirlui.vercel.app/components).

## Pro

Pro components install through the same CLI with a license key:

```bash
export TWIRL_LICENSE=your-key
npx twirl-ui@latest add card-slider
```

## Develop

```bash
npm install
npm run dev        # docs site on http://localhost:5173
npm run registry   # rebuild public/r/*.json
npm run build      # registry + type-check + production build
```

Test the CLI against your local site:

```bash
TWIRL_REGISTRY=http://localhost:5173 node packages/cli/bin/twirl.mjs add marquee
```

### Repo layout

```
registry/
  meta.ts          catalog: names, controls, tiers, prompt + install helpers
  twirl.css      theme tokens and keyframes shipped to users
  free/*.tsx       free component sources (MIT, public)
  pro/*.tsx        pro sources (gitignored, keep in a private repo)
scripts/build-registry.mjs   writes public/r (free) and pro-dist/r (pro)
packages/cli/                the `twirl-ui` npx package
src/                         docs site
```

## License

Free components and tooling: [MIT](./LICENSE).
Pro components: commercial license, see [LICENSE-PRO.md](./LICENSE-PRO.md).
