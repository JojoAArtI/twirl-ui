#!/usr/bin/env node
// Kinetic UI CLI. Zero dependencies: Node 18+ fetch and fs only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { execSync } from "node:child_process";

const REGISTRY = (process.env.KINETIC_REGISTRY || "https://kinetic-ui.dev").replace(/\/$/, "");
// shortcut: pro endpoint just checks a bearer key; swap for your real license server (Lemon Squeezy, Dodo, Stripe) before launch.
const PRO_API = (process.env.KINETIC_PRO_API || `${REGISTRY}/api/pro`).replace(/\/$/, "");
const LICENSE = process.env.KINETIC_LICENSE;

const c = { dim: (s) => `\x1b[2m${s}\x1b[0m`, green: (s) => `\x1b[32m${s}\x1b[0m`, red: (s) => `\x1b[31m${s}\x1b[0m`, violet: (s) => `\x1b[35m${s}\x1b[0m` };
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const has = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? (args.splice(i, 1), true) : false; };

const base = existsSync("src") ? "src" : ".";
const outDir = flag("path") || join(base, "components", "kinetic");
const overwrite = has("overwrite");
const [cmd, ...names] = args;

async function get(url, headers = {}) {
  const r = await fetch(url, { headers });
  if (!r.ok) { const e = new Error(`${r.status} ${url}`); e.status = r.status; throw e; }
  return r.json();
}

function write(path, content) {
  if (existsSync(path) && !overwrite) { console.log(c.dim(`  skip ${path} (exists, use --overwrite)`)); return false; }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(c.green(`  + ${path}`));
  return true;
}

function pm() {
  if (existsSync("pnpm-lock.yaml")) return "pnpm add";
  if (existsSync("yarn.lock")) return "yarn add";
  if (existsSync("bun.lockb") || existsSync("bun.lock")) return "bun add";
  return "npm install";
}

function install(deps) {
  const pkg = existsSync("package.json") ? JSON.parse(readFileSync("package.json", "utf8")) : {};
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  const need = [...new Set(deps)].filter((d) => !have[d]);
  if (!need.length) return;
  const run = `${pm()} ${need.join(" ")}`;
  console.log(c.dim(`  $ ${run}`));
  execSync(run, { stdio: "inherit" });
}

async function init() {
  const theme = await get(`${REGISTRY}/r/kinetic-theme.json`);
  write(join(base, "styles", "kinetic.css"), theme.files[0].content);
  console.log(`\nImport it once in your global CSS:\n  ${c.violet(`@import "./styles/kinetic.css";`)}\nThen tweak --k-accent and friends to match your brand.`);
}

async function add() {
  if (!names.length) return console.log("Usage: kinetic-ui add <component...>");
  const index = await get(`${REGISTRY}/r/index.json`);
  const deps = [];
  if (!existsSync(join(base, "styles", "kinetic.css"))) await init();
  for (const name of names) {
    const meta = index.items.find((i) => i.name === name);
    if (!meta) { console.log(c.red(`✗ ${name}: not found. Run "kinetic-ui list".`)); process.exitCode = 1; continue; }
    let item;
    try {
      if (meta.tier === "pro") {
        if (!LICENSE) { console.log(c.red(`✗ ${name} is Pro. Set KINETIC_LICENSE=<your key> and retry.`)); process.exitCode = 1; continue; }
        item = await get(`${PRO_API}/r/${name}.json`, { Authorization: `Bearer ${LICENSE}` });
      } else {
        item = await get(`${REGISTRY}/r/${name}.json`);
      }
    } catch (e) {
      console.log(c.red(`✗ ${name}: ${e.status === 401 || e.status === 403 ? "license key rejected" : e.message}`));
      process.exitCode = 1;
      continue;
    }
    console.log(`${c.violet("✦")} ${item.title}`);
    for (const f of item.files) write(join(outDir, f.path.split("/").pop()), f.content);
    deps.push(...(item.dependencies || []));
  }
  install(deps);
}

async function list() {
  const index = await get(`${REGISTRY}/r/index.json`);
  for (const i of index.items) console.log(`${i.tier === "pro" ? c.violet("PRO ") : "    "}${i.name.padEnd(20)} ${c.dim(i.description)}`);
}

const cmds = { init, add, list };
if (!cmds[cmd]) {
  console.log(`${c.violet("Kinetic UI")}\n\n  kinetic-ui init            add theme tokens\n  kinetic-ui add <names...>  add components\n  kinetic-ui list            show all components\n\nOptions: --path <dir>  --overwrite\nEnv: KINETIC_LICENSE (pro), KINETIC_REGISTRY (custom host)`);
} else {
  cmds[cmd]().catch((e) => { console.error(c.red(e.message)); process.exit(1); });
}
