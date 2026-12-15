/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Modal.tsx                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dlesieur <dlesieur@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/18 21:19:22 by dlesieur          #+#    #+#             */
/*   Updated: 2026/05/18 21:19:22 by dlesieur         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

import React, { useEffect, useId, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import type { GlassPopupPairProps } from "../atoms/glassPopupSlot";
import { useGlassPresence } from "../hooks/useGlassPresence";
import { modalOverlayClass, modalPanelClass, type ModalPlacement } from "./modalLayout";

const GROW: Pick<GlassPopupPairProps, "opening"> = { opening: "grow" };

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  initialFocusRef?: React.RefObject<HTMLElement>;
  /** Opt-in. "top" anchors the panel 18vh down instead of centring it. Default "center". */
  placement?: ModalPlacement;
  /** Opt-in. Replaces the size width and the entry animation; the overlay surface stays. */
  panelClassName?: string;
  /**
   * Opt-in. The control the dialog grows out of in the liquid-glass library's popup glass, when
   * the app gives it (glass kit 4, K4-1b). The dialog then stays in the DOM while the glass goes
   * back into the control: hidden, inert and no longer modal from the first frame of the close.
   */
  glassAnchor?: HTMLElement | null;
  /** How the glass leaves `glassAnchor`. Default: the control grows into the dialog, and a key plays it too. */
  glassMotion?: Pick<GlassPopupPairProps, "opening" | "keys">;
  children: React.ReactNode;
}

const MODAL_STACK: string[] = [];
let bodyLockCount = 0;
let previousBodyOverflow = "";

const TABBABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function getTabbable(container: HTMLElement | null) {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true",
  );
}

function lockBodyScroll() {
  if (bodyLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  bodyLockCount += 1;
}

function unlockBodyScroll() {
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) document.body.style.overflow = previousBodyOverflow;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  size = "md",
  initialFocusRef,
  placement = "center",
  panelClassName,
  glassAnchor,
  glassMotion = GROW,
  children,
}) => {
  // Focus, the trap, Escape and the scroll lock follow `open`, so all of them end as the close starts (G4-13).
  const { shown, closing, glassy, bind, glass } = useGlassPresence(open, Boolean(glassAnchor), false, glassMotion);
  const titleId = useId();
  const descriptionId = useId();
  const modalId = useMemo(() => crypto.randomUUID(), []);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    MODAL_STACK.push(modalId);
    lockBodyScroll();

    const focusFrame = requestAnimationFrame(() => {
      const target = initialFocusRef?.current ?? getTabbable(dialogRef.current)[0] ?? dialogRef.current;
      target?.focus();
    });

    return () => {
      cancelAnimationFrame(focusFrame);
      const stackIndex = MODAL_STACK.indexOf(modalId);
      if (stackIndex !== -1) MODAL_STACK.splice(stackIndex, 1);
      unlockBodyScroll();
      const previous = previousFocusRef.current;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [initialFocusRef, modalId, open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isTopModal = MODAL_STACK.at(-1) === modalId;
      if (!isTopModal) return;

      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const tabbable = getTabbable(dialogRef.current);
      if (tabbable.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = tabbable[0];
      const last = tabbable[tabbable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalId, onClose, open]);

  if (!shown || typeof document === "undefined") return null;

  return createPortal(
    <div
      // Marks the whole modal surface (backdrop + dialog). A modal portals to
      // document.body, so to any outside-click handler on the page beneath it its
      // clicks look like "outside" clicks — including the backdrop mousedown that
      // dismisses the modal, which re-mounts those handlers mid-dispatch and is then
      // delivered to them. Outside-click handlers skip targets inside this marker.
      data-modal-overlay=""
      data-closing={closing ? "" : undefined}
      className={`${modalOverlayClass(placement)}${closing ? " pointer-events-none" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={(node) => { dialogRef.current = node; bind(node, glassAnchor ?? null); }}
        role="dialog"
        aria-modal={closing ? undefined : "true"}
        aria-hidden={closing || undefined}
        inert={closing || undefined}
        data-glass-popup={glassy ? "" : undefined}
        data-open={glassy && open ? "" : undefined}
        data-ending-style={glassy && closing ? "" : undefined}
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={modalPanelClass(size, panelClassName)}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {title ? <h2 id={titleId} className="sr-only">{title}</h2> : null}
        {description ? <p id={descriptionId} className="sr-only">{description}</p> : null}
        {glass}
        {children}
      </div>
    </div>,
    document.body,
  );
};
