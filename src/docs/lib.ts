import { lazy, type ComponentType } from "react";
import { registry, type Entry } from "../../registry/meta";

// Each component is its own chunk, loaded the first time a preview mounts.
const loaders = import.meta.glob<Record<string, ComponentType<any>>>("../../registry/{free,pro}/*.tsx");
const cache = new Map<string, ComponentType<any>>();
// Raw source only for free components, so pro source never ships in the site bundle.
const sources = import.meta.glob<string>("../../registry/free/*.tsx", { query: "?raw", import: "default" });

export function getComponent(e: Entry): ComponentType<any> | null {
  const key = `../../registry/${e.tier}/${e.name}.tsx`;
  const load = loaders[key];
  if (!load) return null;
  if (!cache.has(key)) cache.set(key, lazy(() => load().then((m) => ({ default: m[e.exportName] }))));
  return cache.get(key)!;
}

export function getSource(e: Entry): Promise<string> | null {
  const load = e.tier === "free" ? sources[`../../registry/free/${e.name}.tsx`] : undefined;
  return load ? load() : null;
}

export function defaults(e: Entry) {
  return Object.fromEntries(e.controls.map((c) => [c.key, c.default]));
}

export function find(name: string) {
  return registry.find((e) => e.name === name);
}

/** Go to a page of this site without a reload. App listens for popstate. */
export function navigate(to: string) {
  history.pushState(null, "", to);
  scrollTo(0, 0); // before the render, or the sidebar highlight animates from its scrolled position
  dispatchEvent(new PopStateEvent("popstate"));
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
