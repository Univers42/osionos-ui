/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   viewportPosition.ts                                :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dlesieur <dlesieur@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/18 21:19:21 by dlesieur          #+#    #+#             */
/*   Updated: 2026/05/18 21:19:21 by dlesieur         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

/* Caveat: the chrome insets are read from CSS custom properties on <html>
   (--osio-float-inset-top/right/bottom/left) and must resolve to plain px; a
   calc() or env() value parses as 0, so that edge falls back to the bare viewport
   and a menu can again slide under the chrome it was meant to clear. Chrome that
   does not publish an inset is invisible to every clamp here. */

export interface FloatingBoundary {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ViewportMenuPosition {
  top: number;
  left: number;
  maxHeight: number;
}

export interface ViewportClampOptions {
  width: number;
  maxHeight?: number;
  margin?: number;
}

export interface TriggerAlignedMenuPositionOptions {
  align?: "start" | "end";
  gap?: number;
  margin?: number;
}

interface TriggerRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface MenuRect {
  width: number;
  height: number;
}

// Below this, the room on the trigger's side is too small to scroll in usefully,
// so the menu leaves the trigger and takes the whole boundary instead.
const MIN_ANCHORED_HEIGHT = 160;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function chromeInset(style: CSSStyleDeclaration | null, edge: string) {
  const value = Number.parseFloat(style?.getPropertyValue(`--osio-float-inset-${edge}`) ?? "");
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function rootStyle() {
  const root = globalThis.document?.documentElement;
  return root && typeof globalThis.getComputedStyle === "function" ? globalThis.getComputedStyle(root) : null;
}

/** The rectangle every floating layer must stay inside: the viewport less the app
 *  chrome the host publishes (a menubar, a bottom navigation), less `margin`. */
export function floatingBoundary(margin = 12): FloatingBoundary {
  const style = rootStyle();
  return {
    top: chromeInset(style, "top") + margin,
    right: globalThis.innerWidth - chromeInset(style, "right") - margin,
    bottom: globalThis.innerHeight - chromeInset(style, "bottom") - margin,
    left: chromeInset(style, "left") + margin,
  };
}

function clampLeft(left: number, width: number, box: FloatingBoundary) {
  return clamp(left, box.left, box.right - width);
}

export function clampViewportMenuPosition(
  x: number,
  y: number,
  options: ViewportClampOptions,
): ViewportMenuPosition {
  const box = floatingBoundary(options.margin ?? 12);
  const maxHeight = Math.min(options.maxHeight ?? 520, box.bottom - box.top);
  return {
    top: clamp(y, box.top, box.bottom - maxHeight),
    left: clampLeft(x, options.width, box),
    maxHeight,
  };
}

/** A menu under (or, with no room, over) its trigger. When neither side holds it whole
 *  it stays on the trigger in the larger side and `maxHeight` makes it scroll. */
export function clampTriggerAlignedMenuPosition(
  triggerRect: TriggerRect,
  menuRect: MenuRect,
  options: TriggerAlignedMenuPositionOptions = {},
) {
  const gap = options.gap ?? 6;
  const box = floatingBoundary(options.margin ?? 12);
  const preferredLeft = options.align === "start" ? triggerRect.left : triggerRect.right - menuRect.width;
  const left = clampLeft(preferredLeft, menuRect.width, box);
  const below = box.bottom - triggerRect.bottom - gap;
  const above = triggerRect.top - gap - box.top;
  if (below >= menuRect.height || (below >= above && below >= MIN_ANCHORED_HEIGHT)) {
    return { top: triggerRect.bottom + gap, left, maxHeight: below };
  }
  if (above >= MIN_ANCHORED_HEIGHT || above >= menuRect.height) {
    const height = Math.min(menuRect.height, above);
    return { top: triggerRect.top - gap - height, left, maxHeight: above };
  }
  const maxHeight = box.bottom - box.top;
  return { top: clamp(triggerRect.bottom + gap, box.top, box.bottom - Math.min(menuRect.height, maxHeight)), left, maxHeight };
}

export function clampAnchoredPanelPosition(
  anchor: { top: number; left: number },
  parentWidth: number,
  panelWidth: number,
  maxHeight: number,
  margin = 12,
) {
  const box = floatingBoundary(margin);
  let left = anchor.left + parentWidth + 8;
  if (left + panelWidth > box.right) {
    left = anchor.left - panelWidth - 8;
  }
  const height = Math.min(maxHeight, box.bottom - box.top);
  return {
    top: clamp(anchor.top, box.top, box.bottom - height),
    left: clampLeft(left, panelWidth, box),
    maxHeight: height,
  };
}

/** A menu opening to the right of a vertical trigger (a rail icon): top edges aligned,
 *  or bottom edges when the room below is the smaller side. `origin` is the corner
 *  touching the trigger, so the menu can grow from it and shrink back into it; a menu
 *  taller than its side scrolls (`maxHeight`) rather than leaving the trigger. */
export function clampTriggerSideMenuPosition(
  triggerRect: TriggerRect,
  menuRect: MenuRect,
  options: Omit<TriggerAlignedMenuPositionOptions, "align"> = {},
) {
  const gap = options.gap ?? 6;
  const box = floatingBoundary(options.margin ?? 12);
  const left = clampLeft(triggerRect.right + gap, menuRect.width, box);
  const down = box.bottom - Math.max(triggerRect.top, box.top);
  const up = Math.min(triggerRect.bottom, box.bottom) - box.top;
  if (down >= menuRect.height || down >= up) {
    return { top: Math.max(triggerRect.top, box.top), left, origin: "left top", maxHeight: down };
  }
  const height = Math.min(menuRect.height, up);
  return { top: Math.min(triggerRect.bottom, box.bottom) - height, left, origin: "left bottom", maxHeight: up };
}
