import { useSyncExternalStore } from "react";

// The canvas glass paints only under the Liquid Glass material and gives way to every preference
// that asks for a plain, solid control; the CSS control is what shows then.
const PLAIN = ["(prefers-reduced-transparency: reduce)", "(forced-colors: active)", "(prefers-contrast: more)"];

/** Calls `onChange` whenever the look can have changed: the material, the theme (written as
 *  attributes and custom properties on <html>), or one of the plain-control preferences. */
export function subscribeAppearance(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-material", "data-theme", "class", "style"] });
  const queries = PLAIN.map((query) => window.matchMedia(query));
  for (const query of queries) query.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    for (const query of queries) query.removeEventListener("change", onChange);
  };
}

export function glassMayPaint(): boolean {
  if (typeof window === "undefined") return false;
  return document.documentElement.dataset.material === "liquid-glass" && !PLAIN.some((query) => window.matchMedia(query).matches);
}

export function useGlassMayPaint(): boolean {
  return useSyncExternalStore(subscribeAppearance, glassMayPaint, () => false);
}
