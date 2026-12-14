import { startTransition, useEffect, useState } from "react";
import { flushSync } from "react-dom";

/** Deep links and restored scroll positions need the full page height straight away. */
function needsFullPage() {
  if (window.location.hash) return true;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "reload" || entry?.type === "back_forward";
}

const whenIdle = (callback: () => void) => {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(callback, 120);
  return () => clearTimeout(id);
};

/**
 * Paints the first screen alone, then mounts the rest one stage per idle period, so the
 * initial render is several short tasks instead of one long one. Any interaction mounts
 * everything at once; in-page links do so before the browser computes the scroll target.
 */
export function useStagedMount(total: number) {
  const [stage, setStage] = useState(() => (needsFullPage() ? total : 0));
  const complete = stage >= total;

  useEffect(() => {
    if (complete) return;
    const finish = () => setStage(total);
    const finishBeforeJump = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.('a[href^="#"]')) flushSync(finish);
    };
    const events = ["scroll", "wheel", "touchstart", "keydown", "pointerdown", "hashchange"] as const;
    events.forEach((name) => window.addEventListener(name, finish, { passive: true }));
    document.addEventListener("click", finishBeforeJump, true);
    return () => {
      events.forEach((name) => window.removeEventListener(name, finish));
      document.removeEventListener("click", finishBeforeJump, true);
    };
  }, [complete, total]);

  useEffect(() => {
    if (complete) return;
    let cancelIdle = () => {};
    const next = () => {
      cancelIdle = whenIdle(() => startTransition(() => setStage((current) => Math.min(total, current + 1))));
    };
    if (document.readyState === "complete") next();
    else window.addEventListener("load", next, { once: true });
    return () => {
      cancelIdle();
      window.removeEventListener("load", next);
    };
  }, [stage, complete, total]);

  return stage;
}
