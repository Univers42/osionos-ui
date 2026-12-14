// The Liquid Glass body of a control: the liquid-glass library's GlassLayer (vendor/kit), which
// paints the host in glass that lights up under a press. Rendered as the FIRST child of a host
// that carries `data-glass-host`; the host keeps its CSS body until the first glass frame is drawn
// and whenever the glass cannot draw (no WebGL2, a lost context, a chunk that failed to load).
//
// Ruling "glass kit 2" (2026-12-14):
// - no pull, and no swell: the library swells a glass by scaling its HOST (1.04 hovered, 1.08
//   pressed, up to 6 px a side), and a Button that grows over a desktop files frame makes that
//   frame refuse edits (measured: a hovered Button flush above a stand-in frame turned its
//   IntersectionObserver v2 isVisible false);
// - no cursor light: with it, every mouse move anywhere redrew every layer on the page (740 draws
//   a second for 16 buttons, measured);
// - no drop shadow: its room made the canvas hang 26 to 30 px below a Button. Without it the
//   canvas still keeps 10 px above and below and 8 px beside, which the files edition cuts off
//   (liquid-glass-controls.css);
// - a layer only near the viewport, and at most MAX_LAYERS of them.

import React, { Suspense, useEffect, useRef, useState } from "react";

import type { GlassBodyProps } from "../atoms/glassBodySlot";
import type { GlassLayerProps } from "./vendor/kit/glass-layer";

const NoLayer = (): null => null;
const Layer = React.lazy<React.ComponentType<GlassLayerProps>>(() =>
  import("./vendor/kit/glass-layer").then(
    (kit) => ({ default: kit.GlassLayer }),
    () => ({ default: NoLayer }),
  ),
);

/** Past this many layers on a page the rest keep their CSS body. The app's busiest screens mount 16 solid buttons. */
export const MAX_LAYERS = 24;
/** A host this close to the viewport gets its layer before it scrolls in. */
const NEAR = "200px";
const OPTICS = { cursorLight: false, shadow: 0 } as const;

let layers = 0;
const told = new WeakMap<Element, (near: boolean) => void>();
let observer: IntersectionObserver | null = null;

function watchNear(host: Element, tell: (near: boolean) => void): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) told.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: NEAR },
  );
  told.set(host, tell);
  observer.observe(host);
  return () => {
    told.delete(host);
    observer?.unobserve(host);
  };
}

/**
 * True while the host is near the viewport and one of the page's layers is free for it.
 * Caveat: a host refused for want of a free layer is not offered one again until it leaves the
 * viewport's reach and comes back; until then it keeps its CSS body beside glass ones.
 */
function useLayerSlot(seat: React.RefObject<HTMLElement | null>): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const host = seat.current?.parentElement;
    if (!host) return undefined;
    let mine = false;
    const give = (near: boolean) => {
      if (near === mine || (near && layers >= MAX_LAYERS)) return;
      mine = near;
      layers += near ? 1 : -1;
      setHeld(near);
    };
    const stop = watchNear(host, give);
    return () => {
      stop();
      give(false);
    };
  }, [seat]);
  return held;
}

export default function GlassBody({ material, disabled = false }: GlassBodyProps) {
  const seat = useRef<HTMLSpanElement>(null);
  const held = useLayerSlot(seat);
  return (
    <>
      <span ref={seat} hidden data-glass-seat="" />
      {held ? (
        <Suspense fallback={null}>
          <Layer material={material} pull={false} swell={false} optics={OPTICS} disabled={disabled} />
        </Suspense>
      ) : null}
    </>
  );
}
