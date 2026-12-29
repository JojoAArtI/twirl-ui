import { useSyncExternalStore } from "react";
import { find } from "./lib";

// Saved components, kept in this browser and shared by every heart on the page.
const KEY = "twirl-saved", listeners = new Set<() => void>();

function load(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((n) => find(n)) : [];
  } catch { return []; }
}
let saved = load();

const subscribe = (cb: () => void) => { listeners.add(cb); return () => void listeners.delete(cb); };
export const useSaved = () => useSyncExternalStore(subscribe, () => saved);

export function toggleSaved(name: string) {
  saved = saved.includes(name) ? saved.filter((n) => n !== name) : [...saved, name];
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
