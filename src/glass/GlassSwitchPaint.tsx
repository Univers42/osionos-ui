// The Liquid Glass switch: Univers42/liquid-glass's Switch (controls/Switch.tsx, MIT, see
// vendor/LICENSE) drawn inside osionos's own Toggle button. Toggle keeps the role, the aria,
// the keyboard and the click; this only paints, on a canvas that overflows the button for the
// lens's swell and shadow and takes no pointer. Loaded lazily, and only under the material.
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { subscribeAppearance } from "./glassMaterial";
import { resolveColours } from "./resolveColour";
import { drawTrack, scaleOptics } from "./vendor/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "./vendor/physics";
import { useGlassCanvas } from "./vendor/useGlassCanvas";

export interface GlassSwitchPaintProps {
  checked: boolean;
  /** The button's own box in CSS px: the track fills it. */
  width: number;
  height: number;
}

// The library's design units: a 60-unit-tall track 137 long under a 51-unit frosted knob 81
// wide. The track's length follows the button, and the knob's width follows the track, so the
// switch keeps the library's proportions in osionos's box.
const TRACK_H = 60;
const LIBRARY = { trackW: 137, knobW: 81, knobH: 51 };
const PAD = (TRACK_H - LIBRARY.knobH) / 2;
const LENS_SCALE = 1.55;
const REFRACTION = 26;
const KNOB_BOUNCE = 0.3;
/** Room around the button for the swollen lens and its shadow, in CSS px. */
const ROOM = { x: 7, top: 6, bottom: 14 };
/** Past this many on a page the rest keep the CSS switch: each glass one holds three canvases
 *  and two textures (devil S-17). */
const MAX_GLASS = 40;
let claimed = 0;

interface Colours {
  track: string;
  accent: string;
  surface: string;
  knob: string;
  knobEdge: string;
}

// The CSS switch's own colours. The knob is --osio-accent-fg, not the library's white: a white
// knob on a pale accent (Mono dark) measured 1.04:1, the accent's own foreground holds 4.5:1 on
// every palette and shipped theme.
const COLOURS: Record<keyof Colours, string> = {
  track: "var(--osio-toggle-off-bg)",
  accent: "var(--osio-accent)",
  surface: "var(--osio-bg-surface)",
  knob: "var(--osio-accent-fg)",
  knobEdge: "color-mix(in srgb, var(--osio-accent-fg) 90%, black)",
};

function readColours(host: Element): Colours | null {
  const names = Object.keys(COLOURS) as (keyof Colours)[];
  const hexes = resolveColours(host, names.map((name) => COLOURS[name]));
  return hexes.every((hex) => hex) ? (Object.fromEntries(names.map((name, index) => [name, hexes[index]])) as unknown as Colours) : null;
}

export default function GlassSwitchPaint({ checked, width, height }: GlassSwitchPaintProps) {
  // Claimed in an effect, not a state initialiser: StrictMode runs an initialiser twice and
  // keeps one, which leaked a claim per mount; an effect's cleanup pairs with each run.
  const [slot, setSlot] = useState(false);
  useEffect(() => {
    if (claimed >= MAX_GLASS) return undefined;
    claimed++;
    setSlot(true);
    return () => {
      claimed--;
      setSlot(false);
    };
  }, []);
  if (!slot) return null;
  return <GlassSwitchCanvas checked={checked} width={width} height={height} />;
}

type Painted = "on" | "off" | null;
const paintedFor = (checked: boolean): Painted => (checked ? "on" : "off");

/**
 * Marks the button (the canvas's parent) with the state the canvas shows, or unmarks it. Written
 * to the DOM in the renderer's own callback, right after the frame is copied: through React state
 * it landed one commit later, and the switch took 36 ms longer than the CSS one to show (p95,
 * glassSwitch.perf.spec.mjs). React renders no such attribute, so it never overwrites it.
 */
function markPainted(button: Element | null | undefined, painted: Painted): void {
  if (!button) return;
  if (painted) button.setAttribute("data-glass-painted", painted);
  else button.removeAttribute("data-glass-painted");
}

function GlassSwitchCanvas({ checked, width, height }: GlassSwitchPaintProps) {
  const unit = height / TRACK_H;
  const trackW = width / unit;
  const knob = { w: (LIBRARY.knobW * trackW) / LIBRARY.trackW, h: LIBRARY.knobH };
  const travel = trackW - knob.w - PAD * 2;
  const room = { x: ROOM.x / unit, top: ROOM.top / unit };
  const colours = useRef<Colours | null>(null);
  const shown = useRef<Painted>(null);
  /** The state the last drawn picture shows (its knob rests, or travels, there). */
  const drawnFor = useRef(checked);
  const sim = useRef({ pos: { x: checked ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, pressed: false });

  const { canvasRef, invalidate } = useGlassCanvas({
    width: width + ROOM.x * 2,
    height: height + ROOM.top + ROOM.bottom,
    unit,
    cursorLight: false,
    onPainted(painted) {
      const next = painted && colours.current !== null ? paintedFor(drawnFor.current) : null;
      if (shown.current === next) return;
      shown.current = next;
      markPainted(canvasRef.current?.parentElement, next);
    },
    step(dt, reduced) {
      const s = sim.current;
      const target = checked ? 1 : 0;
      if (reduced) {
        s.pos = { x: target, v: 0 };
        s.press = { x: s.pressed ? 1 : 0, v: 0 };
        return false;
      }
      // The knob swells into the clear lens while it crosses the track, then settles.
      const travelling = Math.abs(s.pos.x - target) > 0.08;
      const a = stepSpring(s.pos, target, 15, 1 - KNOB_BOUNCE, dt);
      const b = stepSpring(s.press, s.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg) {
      drawnFor.current = checked;
      const s = sim.current;
      const c = colours.current;
      if (c) {
        drawTrack(bg, { x: ROOM.x, y: ROOM.top + height / 2, length: width, height, fillEnd: ROOM.x + width, track: c.track, accent: c.accent, fillOpacity: saturate(s.pos.x) });
      }
      const k = (knob.h * LENS_SCALE) / 120;
      const optics = { ...scaleOptics(sliderOptics, k), refraction: REFRACTION, cornerRadius: 999 };
      const lens = pressedLens(s.press.x, knob, { w: knob.w * LENS_SCALE, h: knob.h * LENS_SCALE }, 1, optics);
      return {
        ...lens,
        x: room.x + PAD + knob.w / 2 + s.pos.x * travel,
        y: room.top + TRACK_H / 2,
        stretchX: 1,
        stretchY: 1,
        shiftX: 0,
        frostCenter: c?.knob,
        frostEdge: c?.knobEdge,
        visible: c !== null,
      };
    },
  });

  // A new state the picture does not show yet unmarks the button in the same commit, so the CSS
  // switch shows it until the renderer paints it. Under reduced motion a click only dirties the
  // view, and the render budget can hold a dirty view back for frames (devil re-ruling 1).
  useLayoutEffect(() => {
    if (shown.current === null || shown.current === paintedFor(checked)) return;
    shown.current = null;
    markPainted(canvasRef.current?.parentElement, null);
  }, [checked, canvasRef]);

  // Colours are read where the switch sits, again whenever the theme or the material changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    // Kept now: by the time an unmount's cleanup runs, React has detached the canvas, and a mark
    // left on the button hid the CSS switch with no canvas in its place.
    const button = canvas?.parentElement;
    if (!canvas) return undefined;
    const refresh = () => {
      colours.current = readColours(canvas);
      if (colours.current) canvas.style.setProperty("--glass-surface", colours.current.surface);
      else {
        shown.current = null;
        markPainted(button, null);
      }
      invalidate();
    };
    refresh();
    const unsubscribe = subscribeAppearance(refresh);
    return () => {
      unsubscribe();
      markPainted(button, null);
    };
  }, [canvasRef, invalidate]);

  // The press swells the lens; Toggle's own click still does the toggling.
  useEffect(() => {
    const button = canvasRef.current?.parentElement;
    if (!button) return undefined;
    const press = (down: boolean) => () => {
      sim.current.pressed = down;
      invalidate();
    };
    const down = press(true);
    const up = press(false);
    button.addEventListener("pointerdown", down);
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(type, up);
    return () => {
      button.removeEventListener("pointerdown", down);
      for (const type of ["pointerup", "pointercancel", "pointerleave"]) button.removeEventListener(type, up);
    };
  }, [canvasRef, invalidate]);

  // Under the button's own focus outline (global.css :focus-visible): Toggle is a stacking
  // context, so a canvas at z-index -1 paints above its background and below its outline. As a
  // plain positioned layer it painted over the outline and darkened it (devil S-8).
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-glass-switch
      className="pointer-events-none absolute -z-1"
      style={{ left: -ROOM.x, top: -ROOM.top, width: width + ROOM.x * 2, height: height + ROOM.top + ROOM.bottom }}
    />
  );
}
