// Captures public/og/<name>.jpg share images. Needs the dev server running and Chrome installed.
// Usage: node scripts/og.mjs [name...]   (no names = every component)
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve as abs } from "node:path";
import { registry } from "../registry/meta.ts";

const site = process.env.SITE ?? "http://localhost:5173";
const bin = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const only = process.argv.slice(2);
const queue = registry.filter((e) => !only.length || only.includes(e.name));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await fetch(site).catch(() => { throw new Error(`Start the dev server first (${site})`); });
mkdirSync("public/og", { recursive: true });

const profile = mkdtempSync(abs("node_modules/.og-"));
const chrome = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1200,630", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--enable-gpu", "--ignore-gpu-blocklist"]);
const base = await new Promise((resolve, reject) => {
  chrome.stderr.on("data", (d) => { const m = String(d).match(/ws:\/\/([^/]+)/); if (m) resolve(`http://${m[1]}`); });
  chrome.on("error", reject);
  setTimeout(() => reject(new Error("Chrome did not start")), 15000).unref();
});

async function open() {
  const { webSocketDebuggerUrl } = await (await fetch(`${base}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(webSocketDebuggerUrl), waiting = new Map();
  let id = 0;
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m); waiting.delete(m.id); };
  await new Promise((r) => { ws.onopen = r; });
  return (method, params = {}) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 15000);
    waiting.set(++id, (m) => { clearTimeout(timer); m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result); });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

const failed = [];
async function worker() {
  const send = await open();
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  // First load fetches the web fonts. Later pages take them from cache.
  await send("Page.navigate", { url: site });
  await sleep(4000);
  for (let e; (e = queue.shift()); ) {
    await send("Page.navigate", { url: `${site}/og/${e.name}` });
    let best = "";
    // Intros and loaders pass through empty frames. The frame with the most detail compresses worst, so keep the largest.
    for (const [wait, at] of [[2000, 0.3], [700, 0.45], [700, 0.6], [900, 0.75]]) {
      await send("Runtime.evaluate", { expression: `(() => { const s = document.querySelector(".overflow-y-auto"); if (s) s.scrollTop = (s.scrollHeight - s.clientHeight) * ${at}; })()` });
      await sleep(wait);
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
      if (data.length > best.length || e.name === "number-ticker") best = data; // digits look broken mid-roll
    }
    if (best.length < 15000) failed.push(e.name);
    writeFileSync(`public/og/${e.name}.jpg`, Buffer.from(best, "base64"));
  }
}
const total = queue.length;
try {
  await Promise.all(Array.from({ length: Math.min(3, total) }, worker));
} finally {
  const closed = new Promise((r) => chrome.on("exit", r));
  chrome.kill();
  await closed;
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
console.log(`share images: ${total}${failed.length ? `, nearly empty, check: ${failed.join(", ")}` : ""}`);
