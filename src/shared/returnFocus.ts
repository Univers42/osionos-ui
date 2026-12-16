/** Fired on an `<iframe>` the host focuses again: only the frame's owner knows its origin and protocol. */
export const FOCUS_RETURNED = "osionos:focus-returned";

/**
 * Hands focus back to an element a menu, launcher or dialog took it from. Focusing a cross-origin
 * frame alone leaves its page's body active (typing goes nowhere), so a frame also gets
 * FOCUS_RETURNED and its owner tells the page inside what to focus (asap #284).
 */
export function returnFocus(element: HTMLElement): void {
  element.focus({ preventScroll: true });
  if (element.tagName === "IFRAME") element.dispatchEvent(new Event(FOCUS_RETURNED));
}
