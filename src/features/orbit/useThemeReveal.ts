import { useEffect, useRef } from "react";
import type { ThemeMode } from "../theme/ThemeProvider";

export function useThemeReveal(setMode: (mode: ThemeMode) => void, reduced: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  const active = useRef<{ transition: ViewTransition; dark: boolean } | null>(null);

  useEffect(() => {
    // WebKit needs the snapshot gone at touchstart to dispatch the native tap.
    // Mouse clicks may still land on <html> even with pointer-events: none.
    let pressed: HTMLElement | null = null;
    const selector = ".orbit-header button, .orbit-header a";
    const controlAt = (e: MouseEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(selector) ?? null;
    function interrupt() {
      // Include router transitions, falling back to our theme transition on older browsers.
      const transition = (document as Document & { activeViewTransition?: ViewTransition | null }).activeViewTransition
        ?? active.current?.transition;
      if (!transition) return;
      void transition.ready.catch(() => {});
      transition.skipTransition();
    }
    function onPointerDown(event: PointerEvent) {
      pressed = null;
      if (event.button !== 0 || !event.isPrimary) return;
      interrupt();
      if (event.target === document.documentElement) pressed = controlAt(event);
      else if (event.target instanceof Element) pressed = event.target.closest(selector);
    }
    function onSnapshotClick(event: MouseEvent) {
      const target = pressed;
      pressed = null;
      if (!target || event.target !== document.documentElement || event.defaultPrevented) return;
      // A new route can start a capture between pointerdown and click.
      interrupt();
      if (controlAt(event) === target) target.dispatchEvent(new MouseEvent("click", event));
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("click", onSnapshotClick);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("click", onSnapshotClick);
      active.current?.transition.skipTransition();
    };
  }, [reduced]);

  function changeTheme() {
    const root = document.documentElement;
    const current = root.classList.contains("dark");
    // Two clicks can arrive before the browser has even taken the first snapshot.
    const dark = !(active.current?.dark ?? current);
    const next = dark ? "dark" : "light";

    function clear() {
      active.current = null;
      delete root.dataset.eclipse;
      root.style.removeProperty("--eclipse-center");
      root.style.removeProperty("--eclipse-radius");
    }
    if (active.current) {
      active.current.transition.skipTransition();
      clear();
    }
    if (current === dark || reduced || document.hidden || !button.current || !document.startViewTransition ||
      !CSS.supports("clip-path", "circle(0px at 0px 0px)")) {
      setMode(next);
      return;
    }

    const rect = button.current.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--eclipse-center", `${x}px ${y}px`);
    root.style.setProperty("--eclipse-radius", `${radius}px`);
    root.dataset.eclipse = "";
    try {
      const transition = document.startViewTransition(() => {
        if (active.current?.transition === transition) setMode(next);
      });
      active.current = { transition, dark };
      const finish = () => { if (active.current?.transition === transition) clear(); };
      // Skipping a capture rejects ready, but the update callback still runs.
      void transition.ready.catch(() => {});
      void transition.finished.then(finish, finish);
    } catch {
      clear();
      setMode(next);
    }
  }
  return { button, changeTheme };
}
