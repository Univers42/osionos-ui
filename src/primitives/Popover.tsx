/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Popover.tsx                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dlesieur <dlesieur@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/06/24 00:00:00 by dlesieur          #+#    #+#             */
/*   Updated: 2026/06/24 00:00:00 by dlesieur         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

import React, { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cx } from "../shared/classNames";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { followAnchor } from "../hooks/followAnchor";
import { clampTriggerAlignedMenuPosition, clampTriggerSideMenuPosition } from "../hooks/viewportPosition";
import { MEASURING_STYLE } from "../hooks/popoverMeasure";
import { GlassPopupSlot, glassPopupSettled } from "../atoms/glassPopupSlot";

/**
 * Popover — thin portaled popover positioned against an anchor element.
 * Props:
 *   anchorRef: React.RefObject<HTMLElement>   the element to align under
 *   open: boolean                              visibility
 *   onClose: () => void                        called on Escape / outside click
 *   align?: "start" | "end"                    (default "start")
 *   side?: "bottom" | "right"                  (default "bottom"); right grows from the anchor's corner
 *   animateExit?: boolean                      plays the entrance backwards before unmounting
 *   glass?: boolean                            the library's popup glass, when the app hands one (glass kit 4)
 *   className?: string
 *   children: React.ReactNode
 * Surface chrome matches Menu: the overlay surface tokens.
 */
export interface PopoverProps {
  anchorRef: React.RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  align?: "start" | "end";
  /** Where the panel opens: below the anchor (default) or beside it, for a vertical rail. */
  side?: "bottom" | "right";
  /** Keep the panel mounted while it plays its entrance backwards into the anchor. */
  animateExit?: boolean;
  /** Swell out of the anchor as one body of the liquid-glass library's glass, when the app hands one (GlassPopupSlot). */
  glass?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** The room the panel has inside the floating boundary; content that can grow past it
 *  caps itself with `max-height: var(--osio-popover-max-h)` and scrolls. */
const MAX_HEIGHT_VAR = "--osio-popover-max-h" as string;
/** The panel's own padding and 1px border sit around the content, so the content gets less. */
const contentMaxHeight = (panelMaxHeight: number) => `calc(${panelMaxHeight}px - 2 * var(--osio-overlay-padding, 0px) - 2px)`;

export const Popover: React.FC<PopoverProps> = ({
  anchorRef, open, onClose, align = "start", side = "bottom", animateExit = false, glass = false, className, children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [glassAnchor, setGlassAnchor] = useState<HTMLElement | null>(null);
  const renderGlassPair = useContext(GlassPopupSlot);
  const glassy = glass && renderGlassPair !== null;
  const [style, setStyle] = useState<React.CSSProperties>(MEASURING_STYLE);
  // `shown` trails `open` by one exit animation when animateExit is set, or until the glass is back in.
  const [shown, setShown] = useState(open);
  if (open !== shown && (open || !(animateExit || glassy))) setShown(open);
  const closing = shown && !open;

  useEffect(() => {
    if (!closing || !glassy || !panel) return undefined;
    let live = true;
    void glassPopupSettled(panel).then(() => { if (live) setShown(false); });
    return () => { live = false; };
  }, [closing, glassy, panel]);

  useEscapeKey(onClose, open);

  useEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const a = anchor.getBoundingClientRect();
      const size = { width: panel.offsetWidth, height: panel.offsetHeight };
      if (side === "right") {
        const pos = clampTriggerSideMenuPosition(a, size);
        setStyle({
          position: "fixed", top: pos.top, left: pos.left, opacity: 1, zIndex: 10003,
          [MAX_HEIGHT_VAR]: contentMaxHeight(pos.maxHeight), transformOrigin: pos.origin, ["--osio-overlay-from-transform" as string]: "translateX(-4px) scale(0.96)",
        });
        return;
      }
      const pos = clampTriggerAlignedMenuPosition(a, size, { align });
      setStyle({
        position: "fixed", top: pos.top, left: pos.left, opacity: 1, zIndex: 10003, [MAX_HEIGHT_VAR]: contentMaxHeight(pos.maxHeight),
      });
    };
    const measure = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return null;
      const a = anchor.getBoundingClientRect();
      return `${a.left},${a.top},${a.right},${a.bottom},${panel.offsetWidth},${panel.offsetHeight},${innerWidth},${innerHeight}`;
    };
    // Follows the anchor while open: it can scroll, resize or slide (a transform) under the panel.
    const stopFollowing = followAnchor(measure, place);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      stopFollowing();
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [align, anchorRef, onClose, open, side]);

  if (!(open || closing) || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={(node) => { panelRef.current = node; setPanel(node); setGlassAnchor(anchorRef.current); }}
      data-osio-popover=""
      data-glass-popup={glassy ? "" : undefined}
      data-open={glassy && open ? "" : undefined}
      data-ending-style={glassy && closing ? "" : undefined}
      style={style}
      onAnimationEnd={(event) => {
        if (closing && !glassy && event.target === event.currentTarget) setShown(false);
      }}
      className={cx(
        "rounded-[var(--osio-overlay-radius)] border border-[var(--osio-overlay-border)] bg-[var(--osio-overlay-bg)] p-[var(--osio-overlay-padding)] shadow-[var(--osio-overlay-shadow)] outline-none",
        closing && "pointer-events-none",
        !glassy && (closing
          ? "animate-[osio-pop-out_var(--osio-dur-fast)_var(--osio-ease-standard)_both]"
          : "animate-[osio-pop-in_var(--osio-dur-fast)_var(--osio-ease-emphasized)]"),
        className,
      )}
    >
      {glassy && panel && glassAnchor ? renderGlassPair({ anchor: glassAnchor, content: panel }) : null}
      {children}
    </div>,
    document.body,
  );
};
