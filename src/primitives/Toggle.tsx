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

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  size = "md",
  label,
  describedBy,
}) => {
  const metrics = SIZES[size];
  const glass = useGlassMayPaint();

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
      className="relative isolate inline-flex shrink-0 items-center rounded-full bg-[var(--osio-toggle-track)] p-0.5 transition-colors duration-[var(--osio-dur-base)] ease-[var(--osio-ease-standard)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--osio-focus-ring-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--osio-bg-page)] disabled:cursor-not-allowed disabled:opacity-55"
      style={{
        width: metrics.trackWidth,
        height: metrics.trackHeight,
        "--osio-toggle-track": checked ? "var(--osio-accent)" : "var(--osio-toggle-off-bg)",
      } as React.CSSProperties}
      onClick={toggle}
      onKeyDown={handleKeyDown}
    >
      {glass && (
        <Suspense fallback={null}>
          {/* Sets data-glass-painted on this button while its canvas shows this very switch; the
              CSS track and knob give way only then (liquid-glass-controls.css). */}
          <GlassSwitchPaint checked={checked} width={metrics.trackWidth} height={metrics.trackHeight} />
        </Suspense>
      )}
      <span
        data-toggle-knob
        className="block rounded-full bg-[var(--osio-accent-fg)] shadow-[var(--osio-e1)] transition-transform duration-[var(--osio-dur-base)] ease-[var(--osio-ease-spring)]"
        style={{
          width: metrics.knob,
          height: metrics.knob,
          transform: checked ? `translateX(${metrics.offset}px)` : "translateX(0)",
        }}
      />
    </button>
  );
};
