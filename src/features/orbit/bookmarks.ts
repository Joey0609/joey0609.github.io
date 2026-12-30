import { useSyncExternalStore } from "react";

const key = "orbit-saved-posts";
const event = "orbit-bookmarks-changed";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(event, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(event, callback);
  };
}
function read() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function parse(raw: string): string[] {
  try {
    const entries = JSON.parse(raw);
    if (Array.isArray(entries)) return entries.filter(item => typeof item === "string");
  } catch { /* Ignore corrupt or outdated local settings. */ }
  return [];
}
export function useBookmarks() {
  return parse(useSyncExternalStore(subscribe, read, () => "[]"));
}
export function toggleBookmark(url: string) {
  const saved = new Set(parse(read()));
  if (saved.has(url)) saved.delete(url);
  else saved.add(url);
  localStorage.setItem(key, JSON.stringify([...saved]));
  window.dispatchEvent(new Event(event));
}
