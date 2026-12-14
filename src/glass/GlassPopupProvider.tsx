import React from "react";

import { GlassPopupSlot, type GlassPopupPairProps } from "../atoms/glassPopupSlot";
import { useGlassControlsRefract, useGlassSmallLens } from "./glassMaterial";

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
 * material may paint. Reduced motion (the OS's or the app's) and the files edition keep the
 * panels' CSS (glass kit 4, G4-7): the popup is all motion.
 */
export function GlassPopupProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const refract = useGlassControlsRefract();
  const still = useGlassSmallLens();
  return <GlassPopupSlot.Provider value={refract && !still ? renderGlassPopupPair : null}>{children}</GlassPopupSlot.Provider>;
}
