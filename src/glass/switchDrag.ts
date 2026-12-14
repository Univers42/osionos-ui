// A pointer on the glass switch, after the library's Switch (controls/Switch.tsx): a press swells
// the lens, a drag slides the knob under the finger, and where it is let go, or which way it was
// flicked, decides the side.
//
// A plain press toggles nothing here: Toggle's own click does, as it does without the glass. A
// drag is answered here, on pointerup, because a click is not sure to follow one (a finger past
// the browser's tap slop gets none) and is not sure not to (a mouse always gets one, a finger
// inside the slop gets one a moment later). So a drag's own click, if it comes, is swallowed:
// the next click on the switch, unless a pointer or a key goes down anywhere first. No timer
// decides it: a finger's click may come any number of milliseconds after the drag.

/** A flick: let go while the knob still moves at least `speed` px per ms (over the last `window`
 *  ms), and it goes the way it was flicked. The library's numbers. */
const FLICK = { speed: 0.11, window: 80 };
/** A pointer that has moved this far is dragging the knob, not clicking the switch. */
const DRAG_AFTER = 3;
/** What starts a new gesture: a click after either is the user's own, never a drag's. */
const NEW_GESTURE = ["pointerdown", "keydown"] as const;

export interface SwitchDragHost {
  /** How far the knob slides from off to on, in CSS px. */
  travel: number;
  isOn: () => boolean;
  toggle: () => void;
  /** The lens swells while the switch is held. */
  press: (held: boolean) => void;
  /** Where the dragged knob is, from 0 (off) to 1 (on); null once no pointer holds it. */
  slide: (position: number | null) => void;
}

interface Drag {
  id: number;
  startX: number;
  startPosition: number;
  position: number;
  moved: boolean;
  trail: { x: number; t: number }[];
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Listens on `button` until the returned function is called. */
export function attachSwitchDrag(button: HTMLButtonElement, host: SwitchDragHost): () => void {
  let drag: Drag | null = null;
  let swallowNextClick = false;
  const localX = (event: PointerEvent) => event.clientX - button.getBoundingClientRect().left;
  const forget = () => {
    swallowNextClick = false;
  };
  const afterDrag = () => {
    swallowNextClick = true;
    for (const type of NEW_GESTURE) window.addEventListener(type, forget, { capture: true, once: true });
  };
  const release = (): Drag | null => {
    const ended = drag;
    drag = null;
    host.press(false);
    host.slide(null);
    return ended;
  };

  const down = (event: PointerEvent) => {
    if (event.button !== 0 || drag || button.disabled) return;
    button.setPointerCapture(event.pointerId);
    const position = host.isOn() ? 1 : 0;
    drag = { id: event.pointerId, startX: localX(event), startPosition: position, position, moved: false, trail: [{ x: localX(event), t: event.timeStamp }] };
    host.press(true);
  };
  const move = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.trail.push({ x: localX(event), t: event.timeStamp });
    while (drag.trail.length > 2 && event.timeStamp - drag.trail[0].t > FLICK.window) drag.trail.shift();
    const dx = localX(event) - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_AFTER) return;
    drag.moved = true;
    drag.position = clamp01(drag.startPosition + dx / host.travel);
    host.slide(drag.position);
  };
  const up = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const ended = release();
    if (!ended?.moved) return;
    afterDrag();
    const first = ended.trail[0];
    const span = event.timeStamp - first.t;
    const speed = span > 0 && span <= FLICK.window * 2 ? (localX(event) - first.x) / span : 0;
    const on = Math.abs(speed) >= FLICK.speed ? speed > 0 : ended.position > 0.5;
    if (on !== host.isOn()) host.toggle();
  };
  // Taken by the browser (a scroll, a system gesture) or by another capture: the knob goes back
  // and nothing is toggled, by a click that may still come either.
  const cancel = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (release()?.moved) afterDrag();
  };
  const click = (event: Event) => {
    if (!swallowNextClick) return;
    swallowNextClick = false;
    event.stopPropagation();
    event.preventDefault();
  };

  button.addEventListener("pointerdown", down);
  button.addEventListener("pointermove", move);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointercancel", cancel);
  button.addEventListener("lostpointercapture", cancel);
  button.addEventListener("click", click, { capture: true });
  return () => {
    button.removeEventListener("pointerdown", down);
    button.removeEventListener("pointermove", move);
    button.removeEventListener("pointerup", up);
    button.removeEventListener("pointercancel", cancel);
    button.removeEventListener("lostpointercapture", cancel);
    button.removeEventListener("click", click, { capture: true });
    for (const type of NEW_GESTURE) window.removeEventListener(type, forget, { capture: true });
    if (drag) release();
  };
}
