// Runs after vite build. Writes one HTML file per component, one per extra page,
// plus 404.html, sitemap.xml, robots.txt and llms.txt.
// The body is plain HTML for crawlers and slow connections. React replaces it on load.
import assert from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { categories, installCmd, pages, pageTitle, registry, SITE } from "../registry/meta.ts";

const shell = readFileSync("dist/index.html", "utf8");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function page({ title, description, url, image, body, noindex }) {
  const swap = (html, find, value) => {
    assert(find.test(html), `index.html no longer matches ${find}`);
    return html.replace(find, (_, before, after) => before + value + after);
  };
  let html = swap(shell, /(<title>).*?(<\/title>)/, esc(title));
  for (const [key, value] of [["og:title", title], ["og:description", description], ["description", description], ["og:url", url], ["og:image", image]]) {
    html = swap(html, new RegExp(`(<meta (?:name|property)="${key}" content=").*?(")`), esc(value));
  }
  html = noindex
    ? swap(html, /()<link rel="canonical".*?>()/, '<meta name="robots" content="noindex" />')
    : swap(html, /(<link rel="canonical" href=").*?(")/, esc(url));
  return swap(html, /(<div id="root">)(<\/div>)/, body);
}

const link = (e) => `<a href="/c/${e.name}" class="block py-1.5 text-sm">${esc(e.title)}</a>`;
const lists = categories
  .map((cat) => `<div class="mb-6"><p class="label mb-2">${cat}</p>${registry.filter((e) => e.category === cat).map(link).join("")}</div>`)
  .join("");
const header = `<header class="mx-auto flex h-16 max-w-[1400px] items-center px-6"><a href="/" class="text-2xl font-extrabold tracking-[-0.04em]">Twirl</a></header>`;

const home = { title: pageTitle(), description: shell.match(/name="description" content="(.*?)"/)[1], url: `${SITE.url}/`, image: `${SITE.url}/og.jpg` };

for (const e of registry) {
  const url = `${SITE.url}/c/${e.name}`, image = `/og/${e.name}.jpg`;
  const props = e.controls.map((c) => `<li><code>${esc(c.key)}</code>: ${esc(c.label)}, default <code>${esc(JSON.stringify(c.default))}</code></li>`).join("");
  const body = `${header}<div class="mx-auto flex max-w-[1400px] gap-10 px-6"><nav class="hidden h-[calc(100vh-4rem)] w-56 shrink-0 overflow-y-auto py-8 pr-3 lg:block">${lists}</nav><main class="min-w-0 flex-1 py-8"><p class="label text-[var(--twirl-muted)]">${e.category}</p><h1 class="mt-1 text-5xl font-extrabold tracking-[-0.03em] md:text-[84px]">${esc(e.title)}</h1><p class="mt-4 max-w-2xl text-lg text-[var(--twirl-muted)]">${esc(e.description)}</p><img src="${image}" alt="Preview of the ${esc(e.title)} React component" width="1200" height="630" class="mt-8 w-full" /><h2 class="mt-12 text-3xl font-extrabold">Installation</h2><pre>${esc(installCmd(e))}</pre>${props && `<h2 class="mt-10 text-3xl font-extrabold">Props</h2><ul>${props}</ul>`}</main></div>`;
  mkdirSync(`dist/c/${e.name}`, { recursive: true });
  writeFileSync(`dist/c/${e.name}/index.html`, page({ title: pageTitle(e), description: `${e.description} ${e.tier === "free" ? "Free" : "Pro"} animated React component for Tailwind CSS.`, url, image: SITE.url + image, body }));
}

for (const p of pages) {
  mkdirSync(`dist${p.path}`, { recursive: true });
  writeFileSync(`dist${p.path}/index.html`, page({ ...p, url: SITE.url + p.path, image: home.image, body: `${header}<main class="mx-auto max-w-[1400px] px-6 pt-10"><h1 class="text-5xl font-extrabold tracking-[-0.03em] md:text-[84px]">${p.label}</h1><p class="mt-4 max-w-2xl text-lg">${esc(p.description)}</p><div class="mt-8">${lists}</div></main>` }));
}

writeFileSync("dist/404.html", page({ ...home, title: `Page not found | ${SITE.name}`, body: "", noindex: true }));
writeFileSync("dist/index.html", page({ ...home, body: `${header}<main class="px-6"><h1 class="py-[18vh] text-center text-5xl font-extrabold tracking-[-0.03em]">Interfaces that melt</h1><p>${esc(home.description)}</p>${lists}</main>` }));
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[home.url, ...pages.map((p) => SITE.url + p.path), ...registry.map((e) => `${SITE.url}/c/${e.name}`)].map((u) => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

// Plain-text catalog for AI tools, see llmstxt.org.
const type = (c) => (c.type === "select" ? c.options.map((o) => JSON.stringify(o)).join(" | ") : c.type === "range" ? `number ${c.min} to ${c.max}` : c.type === "boolean" ? "boolean" : "string");
const entry = (e) => `### ${e.title}${e.tier === "pro" ? " (Pro, needs a license key)" : ""}
${e.description}
- Page: ${SITE.url}/c/${e.name}
- Install: ${installCmd(e)}
- Import: import { ${e.exportName} } from "@/components/twirl/${e.name}"${e.controls.length ? `\n- Main props: ${e.controls.map((c) => `${c.key} (${type(c)}, default ${JSON.stringify(c.default)})`).join("; ")}` : ""}`;
writeFileSync("dist/llms.txt", `# ${SITE.name}

> ${registry.length} animated React components for Tailwind CSS. Each one is a single file that is copied into your project. Free ones are MIT.

- Setup: npx ${SITE.cli}@latest init adds styles/twirl.css with the theme variables. Import it once in the global CSS.
- shadcn: add "@twirl": "${SITE.url}/r/{name}.json" under "registries" in components.json, then npx shadcn@latest add @twirl/<name>. Free components only.
- Source of a free component as JSON: ${SITE.url}/r/<name>.json
- Theme variables: --twirl-bg, --twirl-surface, --twirl-fg, --twirl-muted, --twirl-border, --twirl-ink, --twirl-paper, --twirl-accent, --twirl-accent-2, --twirl-accent-3, --twirl-radius. Dark mode: class="dark" on <html>.
- Reduced motion: wrap the app in <MotionConfig reducedMotion="user"> from motion/react.

${categories.map((cat) => `## ${cat}\n\n${registry.filter((e) => e.category === cat).map(entry).join("\n\n")}`).join("\n\n")}
`);
console.log(`pages: ${registry.length} components, ${pages.length} pages, 404, sitemap, robots, llms.txt`);
