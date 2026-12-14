// The Liquid Glass switch: Univers42/liquid-glass's Switch (controls/Switch.tsx, MIT, see
// vendor/LICENSE) drawn inside osionos's own Toggle button, with the library's shape, white knob,
// numbers, drag and flick. Toggle keeps the role, the aria, the keyboard and the click; this
// paints, on a canvas that overflows the button for the lens's swell and shadow and takes no
// pointer, and follows a finger that drags the knob. Loaded lazily, and only under the material.
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { subscribeAppearance } from "./glassMaterial";
import { resolveColours } from "./resolveColour";
import { attachSwitchDrag } from "./switchDrag";
import { SWITCH } from "./switchShape";
import { drawTrack, scaleOptics } from "./vendor/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "./vendor/physics";
import { useGlassCanvas } from "./vendor/useGlassCanvas";

export interface GlassSwitchPaintProps {
  checked: boolean;
  /** Toggle's own toggle: a drag let go on the other side calls it once. */
  onToggle: () => void;
  /** The button's own box in CSS px: the track fills it. */
  width: number;
  height: number;
}

// The track's length follows the button and the knob's width follows the track, so the switch
// keeps the library's proportions whatever whole pixel the button rounded to.
const PAD = (SWITCH.trackH - SWITCH.knobH) / 2;
const LENS_SCALE = 1.55;
const REFRACTION = 26;
const KNOB_BOUNCE = 0.3;
/** Room around the track for the swollen lens and its shadow, in the library's design units.
 *  The library keeps 60/50/130; the lens at 1.55 overflows the track by 18 at an end and 10
 *  above, and its shadow ends 51 below (measured on the library's own demo, held, light and
 *  dark). Less room is less canvas: every switch holds three of them (devil S-17). */
const ROOM = { x: 36, top: 18, bottom: 58 };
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

// The CSS switch's own colours under the material: the off track is the theme's, the on track
// and the library's white knob are --lg-switch-on and --lg-switch-knob, which
// liquid-glass-controls.css derives from the accent so the knob reads 3:1 on every one. Without
// that sheet they resolve to nothing and the CSS switch stays. Each goes through color-mix so the
// browser hands back sRGB whatever syntax the sheet used.
const srgb = (colour: string) => `color-mix(in srgb, ${colour} 100%, transparent)`;
const COLOURS: Record<keyof Colours, string> = {
  track: "var(--osio-toggle-off-bg)",
  accent: srgb("var(--lg-switch-on)"),
  surface: "var(--osio-bg-surface)",
  knob: srgb("var(--lg-switch-knob)"),
  knobEdge: srgb("var(--lg-switch-knob-edge)"),
};

function readColours(host: Element): Colours | null {
  const names = Object.keys(COLOURS) as (keyof Colours)[];
  const hexes = resolveColours(host, names.map((name) => COLOURS[name]));
  return hexes.every((hex) => hex) ? (Object.fromEntries(names.map((name, index) => [name, hexes[index]])) as unknown as Colours) : null;
}

export default function GlassSwitchPaint({ checked, onToggle, width, height }: GlassSwitchPaintProps) {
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
  return <GlassSwitchCanvas checked={checked} onToggle={onToggle} width={width} height={height} />;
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

function GlassSwitchCanvas({ checked, onToggle, width, height }: GlassSwitchPaintProps) {
  const unit = height / SWITCH.trackH;
  const trackW = width / unit;
  const knob = { w: (SWITCH.knobW * trackW) / SWITCH.trackW, h: SWITCH.knobH };
  const travel = trackW - knob.w - PAD * 2;
  // Whole CSS pixels: a canvas placed on a fraction is snapped by the browser, and its track then
  // sits a fraction off the button's box and bleeds into the focus ring (S-8).
  const room = { x: Math.ceil(ROOM.x * unit), top: Math.ceil(ROOM.top * unit), bottom: Math.ceil(ROOM.bottom * unit) };
  /** What the pointer handlers act on: they outlive a render. */
  const live = useRef({ checked, onToggle });
  useLayoutEffect(() => {
    live.current = { checked, onToggle };
  }, [checked, onToggle]);
  const colours = useRef<Colours | null>(null);
  const shown = useRef<Painted>(null);
  /** The state the last drawn picture shows (its knob rests, or travels, there). */
  const drawnFor = useRef(checked);
  const sim = useRef({ pos: { x: checked ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, pressed: false, dragPos: null as number | null });

  const { canvasRef, invalidate } = useGlassCanvas({
    width: width + room.x * 2,
    height: height + room.top + room.bottom,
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
      const target = s.dragPos ?? (checked ? 1 : 0);
      if (reduced) {
        s.pos = { x: target, v: 0 };
        s.press = { x: s.pressed ? 1 : 0, v: 0 };
        return false;
      }
      // The knob swells into the clear lens while it crosses the track, then settles.
      const travelling = s.dragPos === null && Math.abs(s.pos.x - target) > 0.08;
      const a = s.dragPos === null ? stepSpring(s.pos, target, 15, 1 - KNOB_BOUNCE, dt) : stepSpring(s.pos, target, 40, 1, dt);
      const b = stepSpring(s.press, s.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg) {
      drawnFor.current = checked;
      const s = sim.current;
      const c = colours.current;
      if (c) {
        drawTrack(bg, { x: room.x, y: room.top + height / 2, length: width, height, fillEnd: room.x + width, track: c.track, accent: c.accent, fillOpacity: saturate(s.pos.x) });
      }
      const k = (knob.h * LENS_SCALE) / 120;
      const optics = { ...scaleOptics(sliderOptics, k), refraction: REFRACTION, cornerRadius: 999 };
      const lens = pressedLens(s.press.x, knob, { w: knob.w * LENS_SCALE, h: knob.h * LENS_SCALE }, 1, optics);
      return {
        ...lens,
        x: room.x / unit + PAD + knob.w / 2 + s.pos.x * travel,
        y: room.top / unit + SWITCH.trackH / 2,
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

  // While no pointer holds the switch, the picture's knob rests at, or travels to, the end the
  // mark names. While one drags it, the knob is where the finger put it (devil K-5).
  const travelPx = travel * unit;
  useEffect(() => {
    const button = canvasRef.current?.parentElement;
    if (!(button instanceof HTMLButtonElement)) return undefined;
    return attachSwitchDrag(button, {
      travel: travelPx,
      isOn: () => live.current.checked,
      toggle: () => live.current.onToggle(),
      press(held) {
        sim.current.pressed = held;
        invalidate();
      },
      slide(position) {
        sim.current.dragPos = position;
        invalidate();
      },
    });
  }, [canvasRef, invalidate, travelPx]);

  // Under the button's own focus outline (global.css :focus-visible): Toggle is a stacking
  // context, so a canvas at z-index -1 paints above its background and below its outline. As a
  // plain positioned layer it painted over the outline and darkened it (devil S-8).
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-glass-switch
      className="pointer-events-none absolute -z-1"
      style={{ left: -room.x, top: -room.top, width: width + room.x * 2, height: height + room.top + room.bottom }}
    />
  );
}
