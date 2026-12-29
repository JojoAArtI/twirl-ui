// Builds shadcn-compatible registry JSON.
// Free items -> public/r (served by the site). Pro items -> pro-dist/r (serve behind your license check).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { registry, SITE } from "../registry/meta.ts";

const themeCss = readFileSync("registry/twirl.css", "utf8");
const out = (dir) => (mkdirSync(dir, { recursive: true }), dir);
const pub = out("public/r");
const pro = out("pro-dist/r");

const theme = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "twirl-theme",
  type: "registry:file",
  title: "Twirl theme",
  description: "Design tokens and keyframes used by every Twirl component.",
  files: [{ path: "styles/twirl.css", type: "registry:file", target: "styles/twirl.css", content: themeCss }],
};
writeFileSync(`${pub}/twirl-theme.json`, JSON.stringify(theme, null, 2));

let built = 0, skipped = [];
const catalog = [];
for (const e of registry) {
  const src = `registry/${e.tier}/${e.name}.tsx`;
  if (!existsSync(src)) { skipped.push(e.name); continue; }
  // Demo images live on the docs site; absolute URLs keep defaults working in other projects.
  const content = readFileSync(src, "utf8").replace(/(["'`])\/demo\//g, `$1${SITE.url}/demo/`);
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: e.name,
    type: "registry:component",
    title: e.title,
    description: e.description,
    dependencies: e.dependencies,
    registryDependencies: [`${SITE.url}/r/twirl-theme.json`],
    files: [{ path: `components/twirl/${e.name}.tsx`, type: "registry:component", content }],
    meta: { tier: e.tier, exportName: e.exportName },
  };
  writeFileSync(`${e.tier === "free" ? pub : pro}/${e.name}.json`, JSON.stringify(item, null, 2));
  if (e.tier === "free") catalog.push({ ...item, $schema: undefined, files: item.files.map(({ content, ...f }) => f) });
  built++;
}

writeFileSync(`${pub}/index.json`, JSON.stringify({
  name: "twirl-ui",
  homepage: SITE.url,
  items: registry.map(({ name, title, description, category, tier, dependencies }) => ({ name, title, description, category, tier, dependencies })),
}, null, 2));

// The index the shadcn CLI and its MCP server read for the @twirl namespace.
writeFileSync(`${pub}/registry.json`, JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "twirl", homepage: SITE.url, items: catalog }, null, 2));

console.log(`registry: ${built} built${skipped.length ? `, ${skipped.length} pro sources not present (${skipped.join(", ")})` : ""}`);
