/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Button.tsx                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dlesieur <dlesieur@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/18 21:19:21 by dlesieur          #+#    #+#             */
/*   Updated: 2026/05/18 21:19:21 by dlesieur         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

import React from "react";

import { cx } from "../shared/classNames";
import { BUTTON_TONE_CLASS, type ButtonTone } from "./buttonTones";
import { GlassBodySlot } from "./glassBodySlot";

export type { ButtonTone };
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  size?: ButtonSize;
  /** false: never a glass body. For a Button that says something with its own border or fill (the selected one of a set), which glass would take from it. */
  glass?: boolean;
}

// Canonical control heights (density system) — one height per size, everywhere.
const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: "h-[var(--osio-control-h-sm)] gap-1 px-2.5 text-sm",
  md: "h-[var(--osio-control-h-md)] gap-1.5 px-3 text-sm",
  lg: "h-[var(--osio-control-h-lg)] gap-2 px-4 text-sm",
};

// Shared base: semantic control radius, token-driven motion, tactile press
// (scale via spring), one focus-ring spec. Press is disabled when disabled.
const BASE =
  "inline-flex select-none items-center justify-center rounded-[var(--osio-control-radius)] font-medium " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--osio-dur-fast)] ease-[var(--osio-ease-standard)] " +
  "active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--osio-focus-ring-color)] " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--osio-bg-page)] " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 disabled:shadow-none";

// The tones with a body of their own to turn into glass; ghost and danger-subtle have none.
const GLASS_TONES: ReadonlySet<ButtonTone> = new Set(["default", "primary", "danger"]);

export const Button: React.FC<ButtonProps> = ({
  className,
  tone = "default",
  size = "md",
  type = "button",
  glass: mayBeGlass = true,
  children,
  ...props
}) => {
  const renderGlassBody = React.useContext(GlassBodySlot);
  const glass = renderGlassBody !== null && mayBeGlass && GLASS_TONES.has(tone);
  return (
    // data-osio-button: the theme's text case (--osio-button-transform) applies to action buttons only,
    // never to a raw <button> that shows content such as a page title (osionos#290).
    // data-glass-host: the glass body's canvas, its first child, paints this button (GlassBody).
    <button type={type} data-osio-button="" data-glass-host={glass ? "" : undefined} className={cx(BASE, SIZE_CLASS[size], BUTTON_TONE_CLASS[tone], className)} {...props}>
      {glass ? renderGlassBody({ material: "tinted", disabled: props.disabled }) : null}
      {children}
    </button>
  );
};
