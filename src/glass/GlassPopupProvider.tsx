import React from "react";

import { GlassPopupSlot, type GlassPopupPairProps } from "../atoms/glassPopupSlot";
import { useGlassControlsRefract, useGlassMotionReduced } from "./glassMaterial";

// The popup is its own chunk, fetched the first time a panel opens with the glass asked. A chunk
// that fails to load draws nothing, and the panel keeps its CSS.
const LazyPair = React.lazy(() => import("./GlassPopupPair").catch(() => ({ default: () => null })));
const renderGlassPopupPair = (props: GlassPopupPairProps) => (
  <React.Suspense fallback={null}>
    <LazyPair {...props} />
  </React.Suspense>
);

/**
 * Hands every panel that asks a popup of the library's glass while Refracting is asked and the
 * material may paint. Reduced motion (the OS's or the app's) keeps the panels' CSS: the popup is
 * all motion. The files edition gets the glass too (G4-7a): an open panel covers a files frame
 * as its CSS one does, and a Button's lens there stays small (glassSmallLens, G3-19).
 */
export function GlassPopupProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const refract = useGlassControlsRefract();
  const still = useGlassMotionReduced();
  return <GlassPopupSlot.Provider value={refract && !still ? renderGlassPopupPair : null}>{children}</GlassPopupSlot.Provider>;
}
