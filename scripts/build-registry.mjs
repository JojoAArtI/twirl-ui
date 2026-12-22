// Builds shadcn-compatible registry JSON.
// Free items -> public/r (served by the site). Pro items -> pro-dist/r (serve behind your license check).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { registry, SITE } from "../registry/meta.ts";

const themeCss = readFileSync("registry/kinetic.css", "utf8");
const out = (dir) => (mkdirSync(dir, { recursive: true }), dir);
const pub = out("public/r");
const pro = out("pro-dist/r");

const theme = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "kinetic-theme",
  type: "registry:file",
  title: "Kinetic theme",
  description: "Design tokens and keyframes used by every Kinetic component.",
  files: [{ path: "styles/kinetic.css", type: "registry:file", target: "styles/kinetic.css", content: themeCss }],
};
writeFileSync(`${pub}/kinetic-theme.json`, JSON.stringify(theme, null, 2));

let built = 0, skipped = [];
for (const e of registry) {
  const src = `registry/${e.tier}/${e.name}.tsx`;
  if (!existsSync(src)) { skipped.push(e.name); continue; }
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: e.name,
    type: "registry:component",
    title: e.title,
    description: e.description,
    dependencies: e.dependencies,
    registryDependencies: [`${SITE.url}/r/kinetic-theme.json`],
    files: [{ path: `components/kinetic/${e.name}.tsx`, type: "registry:component", content: readFileSync(src, "utf8") }],
    meta: { tier: e.tier, exportName: e.exportName },
  };
  writeFileSync(`${e.tier === "free" ? pub : pro}/${e.name}.json`, JSON.stringify(item, null, 2));
  built++;
}

writeFileSync(`${pub}/index.json`, JSON.stringify({
  name: "kinetic-ui",
  homepage: SITE.url,
  items: registry.map(({ name, title, description, category, tier, dependencies }) => ({ name, title, description, category, tier, dependencies })),
}, null, 2));

console.log(`registry: ${built} built${skipped.length ? `, ${skipped.length} pro sources not present (${skipped.join(", ")})` : ""}`);
