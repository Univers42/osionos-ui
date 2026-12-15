import { createContext, type ReactNode } from "react";

export interface GlassPopupPairProps {
  /** The control that opens the panel: the glass swells out of its whole box. */
  anchor: HTMLElement;
  /** The panel. It carries data-open while open and data-ending-style while it closes. */
  content: HTMLElement;
  /** `stretch`: the panel swells out of the control and holds on by a neck that snaps. `grow`: the control's glass grows into the panel. `morph`: the control itself becomes the panel (the launcher). */
  opening?: "stretch" | "grow" | "morph";
  /** `snap` (the library's default): opened or shut by a key, it is there or gone at once. `play`: a key plays the motion too. */
  keys?: "snap" | "play";
}

/**
 * The liquid-glass library's popup (glass/vendor/kit/glass-popup.tsx) for a panel and the control
 * that opens it; null, the default, keeps the panel's CSS. The app fills it
 * (glass/GlassPopupProvider). It lives outside glass/ because the desktop files frame bundles
 * the primitives and must never reach the glass renderers (vite.editor.config.ts, glass kit 4
 * G4-6). The panel stays mounted while it closes until `glassPopupSettled` resolves.
 */
export const GlassPopupSlot = createContext<((props: GlassPopupPairProps) => ReactNode) | null>(null);

// Caveat: the glass's exit decides when the panel leaves; one that never ends is cut at 600 ms
// (G4-5), so a slow GPU can see the panel go before the glass is back inside the control.
const SETTLE_CEILING_MS = 600;

/** Resolves once every animation inside `content` has finished, or after the ceiling. */
export function glassPopupSettled(content: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    // A frame after data-ending-style, so the CSS that holds the panel has started.
    requestAnimationFrame(() => {
      const ceiling = setTimeout(resolve, SETTLE_CEILING_MS);
      const all = content.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined));
      void Promise.all(all).then(() => {
        clearTimeout(ceiling);
        resolve();
      });
    });
  });
}
