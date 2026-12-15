import { useSyncExternalStore } from "react";

// The canvas glass paints only under the Liquid Glass material and gives way to every preference
// that asks for a plain, solid control; the CSS control is what shows then.
const PLAIN = ["(prefers-reduced-transparency: reduce)", "(forced-colors: active)", "(prefers-contrast: more)"];
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();
let unwatch: (() => void) | null = null;

/** One observer and one set of media listeners for the page, however many controls ask. */
function watchAppearance(): () => void {
  const tell = () => {
    for (const listener of [...listeners]) listener();
  };
  const observer = new MutationObserver(tell);
  // data-motion and data-osio-files-frames: what keeps a slider's lens small (glassSmallLens).
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-material", "data-glass-controls", "data-theme", "data-motion", "data-osio-files-frames", "class", "style"] });
  const queries = [...PLAIN, REDUCED_MOTION].map((query) => window.matchMedia(query));
  for (const query of queries) query.addEventListener("change", tell);
  return () => {
    observer.disconnect();
    for (const query of queries) query.removeEventListener("change", tell);
  };
}

/** Calls `onChange` whenever the look can have changed: the material, the owner's ask for
 *  refracting controls, the theme (written as attributes and custom properties on <html>), or one
 *  of the plain-control preferences. */
export function subscribeAppearance(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  listeners.add(onChange);
  unwatch ??= watchAppearance();
  return () => {
    listeners.delete(onChange);
    if (listeners.size > 0) return;
    unwatch?.();
    unwatch = null;
  };
}

export function glassMayPaint(): boolean {
  if (typeof window === "undefined") return false;
  return document.documentElement.dataset.material === "liquid-glass" && !PLAIN.some((query) => window.matchMedia(query).matches);
}

export function useGlassMayPaint(): boolean {
  return useSyncExternalStore(subscribeAppearance, glassMayPaint, () => false);
}

/** The owner asked for refracting controls (Appearance) and the glass may paint. */
export function glassControlsRefract(): boolean {
  return glassMayPaint() && document.documentElement.dataset.glassControls === "refracting";
}

export function useGlassControlsRefract(): boolean {
  return useSyncExternalStore(subscribeAppearance, glassControlsRefract, () => false);
}

/** Reduced motion, the app's choice or the OS's: a popup keeps its CSS panel (G4-7a-1). */
export function glassMotionReduced(): boolean {
  if (typeof window === "undefined") return true;
  const { motion } = document.documentElement.dataset;
  return motion === "reduce" || (motion !== "full" && window.matchMedia(REDUCED_MOTION).matches);
}

export function useGlassMotionReduced(): boolean {
  return useSyncExternalStore(subscribeAppearance, glassMotionReduced, () => true);
}

/** A held glass may not grow past its own row: reduced motion (the app's choice or the OS's), and
 *  the desktop files edition, where anything painted over a files frame makes it refuse edits
 *  (ruling "glass kit 3", G3-19). */
export function glassSmallLens(): boolean {
  if (typeof window === "undefined") return true;
  const { dataset } = document.documentElement;
  return dataset.motion === "reduce" || dataset.osioFilesFrames !== undefined || (dataset.motion !== "full" && window.matchMedia(REDUCED_MOTION).matches);
}

export function useGlassSmallLens(): boolean {
  return useSyncExternalStore(subscribeAppearance, glassSmallLens, () => true);
}
