import React from "react";

import { GlassPopupSlot, type GlassPopupPairProps } from "../atoms/glassPopupSlot";
import { useGlassControlsRefract, useGlassMotionReduced } from "./glassMaterial";

/** A popup with no glass to draw it: the panel takes its CSS overlay, as without WebGL2 (P7). */
function GlassOff({ content }: GlassPopupPairProps): null {
  React.useLayoutEffect(() => {
    content.setAttribute("data-glass-off", "");
  }, [content]);
  return null;
}

// The popup is its own chunk. It is fetched once the app is idle, so the first panel opened does
// not wait on it with its rows hidden; a chunk that fails to load leaves the panels their CSS.
type Pair = React.ComponentType<GlassPopupPairProps>;
let loadedPair: Pair | null = null;
let pairLoad: Promise<{ default: Pair }> | null = null;
const loadPair = () =>
  (pairLoad ??= import("./GlassPopupPair")
    .catch(() => ({ default: GlassOff }))
    .then((module: { default: Pair }) => {
      loadedPair = module.default;
      return module;
    }));
const LazyPair = React.lazy(loadPair);
// A loaded pair is rendered as itself, never through the lazy boundary. React holds a boundary
// that suspended for up to 300 ms before showing its content, even when the chunk was already
// fetched: the first menu of a session waited 300 ms with no glass on the Mac (0.6.92, measured
// per frame 2026-12-16). Caveat: a panel open while the chunk arrives swaps the lazy pair for the
// loaded one and its glass starts its opening again, which happens only before the idle fetch.
const renderGlassPopupPair = (props: GlassPopupPairProps) =>
  loadedPair ? (
    React.createElement(loadedPair, props)
  ) : (
    <React.Suspense fallback={null}>
      <LazyPair {...props} />
    </React.Suspense>
  );

function usePrefetch(active: boolean): void {
  React.useEffect(() => {
    if (!active) return undefined;
    if (typeof requestIdleCallback !== "function") {
      const timer = setTimeout(() => void loadPair(), 200);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(() => void loadPair(), { timeout: 2000 });
    return () => cancelIdleCallback(idle);
  }, [active]);
}

/**
 * Hands every panel that asks a popup of the library's glass while Refracting is asked and the
 * material may paint. Reduced motion (the OS's or the app's) keeps the panels' CSS: the popup is
 * all motion. The files edition gets the glass too (G4-7a): an open panel covers a files frame
 * as its CSS one does, and a Button's lens there stays small (glassSmallLens, G3-19).
 */
export function GlassPopupProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const refract = useGlassControlsRefract();
  const still = useGlassMotionReduced();
  const active = refract && !still;
  usePrefetch(active);
  return <GlassPopupSlot.Provider value={active ? renderGlassPopupPair : null}>{children}</GlassPopupSlot.Provider>;
}
