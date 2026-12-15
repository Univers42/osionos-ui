import { useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { GlassPopupSlot, glassPopupSettled, type GlassPopupPairProps } from "../atoms/glassPopupSlot";

export interface GlassPresence {
  /** The panel is in the DOM: open, or closing while its exit plays. */
  shown: boolean;
  closing: boolean;
  /** The panel asked for the glass and the app gives it: the glass, not the panel's CSS, animates. */
  glassy: boolean;
  /** Ends a CSS exit (an animationend on the panel). */
  finish: () => void;
  /** The panel's ref: takes the panel and, at the same commit, the control that opens it. */
  bind: (panel: HTMLElement | null, anchor: HTMLElement | null) => void;
  /** The glass pair for the bound panel, or null while there is none. */
  glass: ReactNode;
}

/**
 * Keeps a panel mounted through its exit: one CSS animation when `cssExit` is set, or the glass
 * going back into its control (glass kit 4, G4-5). A panel with neither leaves at once.
 */
export function useGlassPresence(open: boolean, wantsGlass: boolean, cssExit = false, motion?: Pick<GlassPopupPairProps, "opening" | "keys">): GlassPresence {
  const renderPair = useContext(GlassPopupSlot);
  const glassy = wantsGlass && renderPair !== null;
  const [shown, setShown] = useState(open);
  if (open !== shown && (open || !(cssExit || glassy))) setShown(open);
  const closing = shown && !open;
  // Two states, not one object: a ref callback runs with null then the node at every commit, and
  // only equal identities let React skip the re-render.
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!closing || !glassy || !panel) return undefined;
    let live = true;
    void glassPopupSettled(panel).then(() => { if (live) setShown(false); });
    return () => { live = false; };
  }, [closing, glassy, panel]);

  const finish = useCallback(() => setShown(false), []);
  const bind = useCallback((next: HTMLElement | null, control: HTMLElement | null) => {
    setPanel(next);
    setAnchor(control);
  }, []);
  const glass = glassy && panel && anchor ? renderPair({ anchor, content: panel, ...motion }) : null;
  return { shown, closing, glassy, finish, bind, glass };
}
