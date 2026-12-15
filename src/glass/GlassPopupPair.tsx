import type { ReactElement } from "react";
import { createPortal } from "react-dom";

import type { GlassPopupPairProps } from "../atoms/glassPopupSlot";
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from "./vendor/kit/glass-popup";

/**
 * The library's popup glass laid into an app control and its panel: the anchor's canvas goes
 * into the control and the surface's into the panel, so the app keeps its own panel, keys,
 * focus and ARIA and the library brings the material (glass kit 4, K4-0).
 */
export default function GlassPopupPair({ anchor, content, opening = "stretch", keys = "snap" }: GlassPopupPairProps): ReactElement | null {
  const popup = useGlassPopup({ opening, keys });
  return (
    <>
      {createPortal(<GlassPopupAnchor popup={popup} />, anchor)}
      {createPortal(<GlassPopupSurface popup={popup} />, content)}
    </>
  );
}
