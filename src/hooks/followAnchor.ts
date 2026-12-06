/** The frame clock `followAnchor` polls on; injectable so the loop is testable without a DOM. */
export interface FrameClock {
  request: (callback: () => void) => number;
  cancel: (id: number) => void;
}

const browserFrames: FrameClock = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (id) => cancelAnimationFrame(id),
};

/**
 * Keeps a floating panel on its anchor: every frame, `measure` returns a key for the geometry
 * (anchor box, panel size, viewport) or null while unmounted, and `place` runs when it changed.
 * Polling is the only signal that sees an anchor carried by a CSS transform (a phone page
 * sliding in): transforms fire no resize, scroll or ResizeObserver event.
 * Caveat: one getBoundingClientRect per frame while the panel is open; a change between two
 * frames is caught a frame late (16 ms), never missed. Returns the stop function.
 */
export function followAnchor(measure: () => string | null, place: () => void, frames: FrameClock = browserFrames) {
  let last: string | null = null;
  let id = 0;
  const tick = () => {
    const key = measure();
    if (key !== null && key !== last) {
      last = key;
      place();
    }
    id = frames.request(tick);
  };
  id = frames.request(tick);
  return () => frames.cancel(id);
}
