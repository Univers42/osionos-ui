// The Liquid Glass slider: Univers42/liquid-glass's RangeSlider (controls/RangeSlider.tsx, MIT,
// see vendor/LICENSE) drawn under osionos's own <input type="range">. The input keeps the pointer,
// the keyboard, the value and the accessibility; this only listens (ruling "glass kit 3", G3-14):
// it reads the value it is given, and the input's pointerdown and pointerup for the press. It never
// writes the input. Loaded lazily, only under the material with Refracting asked.
//
// The library's own numbers: a 12 px track (its md size), a white pill thumb 132 x 68 design units
// that turns to a clear lens 245 x 120 while held, the same springs and optics. One change: the
// thumb sits where the native thumb is (its centre travels the track less one thumb), not where
// the library's clamp puts it, so a drag lands on the value the input reports (G3-16).
import { useEffect, useLayoutEffect, useRef, type ReactElement } from "react";

import { subscribeAppearance } from "./glassMaterial";
import { resolveColours } from "./resolveColour";
import { drawTrack, scaleOptics } from "./vendor/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "./vendor/physics";
import { useGlassCanvas } from "./vendor/useGlassCanvas";

/** The library's slider in design units (RangeSlider.tsx). */
const TRACK = 32;
const REST = { w: 132, h: 68 };
const LENS = { w: 245, h: 120 };
/** No taller than the thumb at rest: the smallest lens the library allows (G3-19). */
export const SMALL_LENS = REST.h / LENS.h;
const ROOM = { x: 80, top: 80, bottom: 220 };
const OPTICS = { ...sliderOptics, refraction: 37, dispersion: 0.12, rimIntensity: 0.55, magnification: 0 };
const MOTION_SMOOTHING = 30;
const MOTION_STRETCH = 3;

/** The track's height in CSS px, and what follows from it: the native thumb is the resting pill. */
export const SLIDER_TRACK_PX = 12;
const UNIT = SLIDER_TRACK_PX / TRACK;
export const SLIDER_THUMB_PX = { w: Math.round(REST.w * UNIT), h: Math.round(REST.h * UNIT) };

export interface GlassSliderPaintProps {
  /** Where the value sits, 0 to 1. */
  fraction: number;
  /** The input's box in CSS px. */
  width: number;
  height: number;
  /** A lens no taller than the thumb: reduced motion (the app's or the OS's) and the files edition. */
  smallLens: boolean;
}

interface Colours {
  track: string;
  accent: string;
  thumb: string;
  thumbEdge: string;
}

// The switch's colours (liquid-glass-controls.css): the filled part is the accent dimmed until the
// library's white pill reads 3:1 on it, and the pill is that same knob. The rest of the track is
// the theme's subtle ground, 3:1 off the fill wherever the theme's accent is 3:1 off its own
// ground (tests/canvas/glass-slider.test.ts, G3-18).
const srgb = (colour: string) => `color-mix(in srgb, ${colour} 100%, transparent)`;
const COLOURS: Record<keyof Colours, string> = {
  track: "var(--osio-bg-subtle)",
  accent: srgb("var(--lg-switch-on)"),
  thumb: srgb("var(--lg-switch-knob)"),
  thumbEdge: srgb("var(--lg-switch-knob-edge)"),
};

function readColours(host: Element): Colours | null {
  const names = Object.keys(COLOURS) as (keyof Colours)[];
  const hexes = resolveColours(host, names.map((name) => COLOURS[name]));
  return hexes.every((hex) => hex) ? (Object.fromEntries(names.map((name, index) => [name, hexes[index]])) as unknown as Colours) : null;
}

/** Marks the wrapper (the canvas's parent) while a glass frame is on screen, so the sheet can let
 *  the input's own track and thumb go transparent; unmarked, the CSS slider shows. */
function markPainted(wrapper: Element | null | undefined, painted: boolean): void {
  if (!wrapper) return;
  if (painted) wrapper.setAttribute("data-glass-ready", "");
  else wrapper.removeAttribute("data-glass-ready");
}

export default function GlassSliderPaint({ fraction, width, height, smallLens }: GlassSliderPaintProps): ReactElement | null {
  const scale = smallLens ? SMALL_LENS : 1;
  const optics = scale === 1 ? OPTICS : scaleOptics(OPTICS, scale);
  const held = { w: LENS.w * scale, h: LENS.h * scale };
  const room = { x: Math.ceil(ROOM.x * UNIT), top: Math.ceil(ROOM.top * UNIT), bottom: Math.ceil(ROOM.bottom * UNIT) };
  const length = width / UNIT;
  const travel = (width - SLIDER_THUMB_PX.w) / UNIT;
  const colours = useRef<Colours | null>(null);
  const sim = useRef({ pos: { x: fraction, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, stretch: 0, pressed: false });

  const { canvasRef, invalidate } = useGlassCanvas({
    width: width + room.x * 2,
    height: height + room.top + room.bottom,
    unit: UNIT,
    cursorLight: false,
    onPainted(now) {
      markPainted(canvasRef.current?.parentElement, now && colours.current !== null);
    },
    step(dt, reduced) {
      const s = sim.current;
      const pressTarget = s.pressed ? 1 : 0;
      if (reduced) {
        s.pos = { x: fraction, v: 0 };
        s.press = { x: pressTarget, v: 0 };
        s.stretch = 0;
        return false;
      }
      const moving = stepSpring(s.pos, fraction, MOTION_SMOOTHING, 1, dt);
      const stretch = Math.max(-0.04, Math.min(0.04, s.pos.v * length * 3e-5 * MOTION_STRETCH));
      s.stretch += (stretch - s.stretch) * Math.min(1, dt * 18);
      const pressing = stepSpring(s.press, pressTarget, PRESS.omega, PRESS.zeta, dt);
      return moving || pressing || Math.abs(s.stretch) > 1e-4;
    },
    draw(bg) {
      const s = sim.current;
      const c = colours.current;
      const thumbX = SLIDER_THUMB_PX.w / 2 / UNIT + saturate(s.pos.x) * travel;
      const y = room.top + height / 2;
      if (c) drawTrack(bg, { x: room.x, y, length: width, height: SLIDER_TRACK_PX, fillEnd: room.x + thumbX * UNIT, track: c.track, accent: c.accent });
      const lens = pressedLens(s.press.x, REST, held, 1, optics);
      return {
        ...lens,
        x: room.x / UNIT + thumbX,
        y: y / UNIT,
        stretchX: 1 + Math.abs(s.stretch),
        stretchY: 1 - Math.abs(s.stretch) * 0.45,
        shiftX: s.stretch * -60,
        // The resting thumb is the switch's pill (white, dark on an accent as light as white); it
        // turns to glass only while held.
        frostCenter: c?.thumb,
        frostEdge: c?.thumbEdge,
        visible: c !== null,
      };
    },
  });

  // A new value repaints; the spring carries the thumb there.
  useLayoutEffect(() => {
    invalidate();
  }, [fraction, invalidate]);

  // Colours are read where the slider sits, again whenever the theme or the material changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = canvas?.parentElement;
    if (!canvas) return undefined;
    const refresh = () => {
      colours.current = readColours(canvas);
      if (!colours.current) markPainted(wrapper, false);
      invalidate();
    };
    refresh();
    const unsubscribe = subscribeAppearance(refresh);
    return () => {
      unsubscribe();
      markPainted(wrapper, false);
    };
  }, [canvasRef, invalidate]);

  // The press, heard from the input (G3-14): down on it, up anywhere.
  useEffect(() => {
    const input = canvasRef.current?.parentElement?.querySelector("input[type='range']");
    if (!input) return undefined;
    const press = (held: boolean) => () => {
      if (sim.current.pressed === held) return;
      sim.current.pressed = held;
      invalidate();
    };
    const down = press(true);
    const up = press(false);
    input.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      input.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [canvasRef, invalidate]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-glass-slider=""
      className="pointer-events-none absolute -z-1"
      style={{ left: -room.x, top: -room.top, width: width + room.x * 2, height: height + room.top + room.bottom }}
    />
  );
}
