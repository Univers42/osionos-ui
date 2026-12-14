/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Toggle.tsx                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dlesieur <dlesieur@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/05/18 21:19:22 by dlesieur          #+#    #+#             */
/*   Updated: 2026/05/18 21:19:22 by dlesieur         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

import React, { Suspense, useCallback } from "react";

import { useGlassMayPaint } from "../glass/glassMaterial";
import { switchShape } from "../glass/switchShape";
import { cx } from "../shared/classNames";

// The Liquid Glass switch is its own chunk, fetched the first time a switch shows under the
// material. A chunk that fails to load paints nothing, and the CSS switch stays (devil S-5).
const GlassSwitchPaint = React.lazy(() => import("../glass/GlassSwitchPaint").catch(() => ({ default: () => null })));

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
  describedBy?: string;
}

const SIZES = {
  sm: { trackWidth: 26, trackHeight: 14, knob: 10, offset: 12 },
  md: { trackWidth: 34, trackHeight: 18, knob: 14, offset: 16 },
} as const;

// Under the Liquid Glass material a switch takes the library's shape at these heights: its
// smallest (22 px) for the usual switch, and the same proportions one step down for a dense row.
const GLASS_HEIGHT = { sm: 18, md: 22 } as const;

const TRACK =
  "relative isolate inline-flex shrink-0 items-center rounded-full bg-[var(--osio-toggle-track)] transition-colors duration-[var(--osio-dur-base)] ease-[var(--osio-ease-standard)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--osio-focus-ring-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--osio-bg-page)] disabled:cursor-not-allowed disabled:opacity-55";
const KNOB = "block rounded-full shadow-[var(--osio-e1)] transition-transform duration-[var(--osio-dur-base)] ease-[var(--osio-ease-spring)]";

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  size = "md",
  label,
  describedBy,
}) => {
  const metrics = SIZES[size];
  // The library's shape while the glass may paint; osionos's own switch otherwise.
  const shape = useGlassMayPaint() ? switchShape(GLASS_HEIGHT[size]) : null;

  const toggle = useCallback(() => {
    if (!disabled) onChange(!checked);
  }, [checked, disabled, onChange]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      toggle();
    },
    [toggle],
  );

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      aria-label={label ?? "Toggle setting"}
      aria-describedby={describedBy}
      disabled={disabled}
      // touch-pan-y: a finger moving sideways on the glass switch slides its knob; one moving up
      // or down still scrolls the page.
      className={cx(TRACK, shape ? "touch-pan-y" : "p-0.5")}
      style={{
        width: shape?.width ?? metrics.trackWidth,
        height: shape?.height ?? metrics.trackHeight,
        padding: shape?.pad,
        "--osio-toggle-track": checked ? (shape ? "var(--lg-switch-on, var(--osio-accent))" : "var(--osio-accent)") : "var(--osio-toggle-off-bg)",
      } as React.CSSProperties}
      onClick={toggle}
      onKeyDown={handleKeyDown}
    >
      {shape && (
        <Suspense fallback={null}>
          {/* Sets data-glass-painted on this button while its canvas shows this very switch; the
              CSS track and knob give way only then (liquid-glass-controls.css). */}
          <GlassSwitchPaint checked={checked} onToggle={toggle} width={shape.width} height={shape.height} />
        </Suspense>
      )}
      {shape ? (
        // The library's knob, in CSS until the canvas draws it: a white pill on every theme
        // (--lg-switch-knob and the track's --lg-switch-on, liquid-glass-controls.css).
        <span
          data-toggle-knob
          className={cx(KNOB, "bg-[var(--lg-switch-knob,var(--osio-accent-fg))]")}
          style={{ width: shape.knobWidth, height: shape.knobHeight, transform: `translateX(${checked ? shape.travel : 0}px)` }}
        />
      ) : (
        <span
          data-toggle-knob
          className={cx(KNOB, "bg-[var(--osio-accent-fg)]")}
          style={{ width: metrics.knob, height: metrics.knob, transform: `translateX(${checked ? metrics.offset : 0}px)` }}
        />
      )}
    </button>
  );
};
