# Vendored: Univers42/liquid-glass controls renderer

The WebGL2 renderer behind the library's controls, copied from
`github.com/Univers42/liquid-glass` at commit `4fe6b2c`, MIT (see `LICENSE`).
`../GlassSwitchPaint.tsx` uses it to draw osionos's Toggle as the library's Switch.

| file | upstream path (`src/components/liquid-glass/`) | changed |
|---|---|---|
| `draw.ts` | `controls/glass/draw.ts` | no |
| `physics.ts` | `controls/glass/physics.ts` | no |
| `refractionMap.ts` | `controls/glass/refractionMap.ts` | no |
| `tokens.ts` | `controls/glass/tokens.ts` | no |
| `useGlassCanvas.ts` | `controls/glass/useGlassCanvas.ts` | no |
| `runtime.ts` | `controls/glass/runtime.ts` | yes, below |
| `engine.ts` | `engine.ts` (only `Spring`, `stepSpring`, `LIGHT`, `HANDED_ON`) | extract |

## osionos changes to `runtime.ts`

Each one carries an `osionos` comment in the file. `tests/canvas/glass-switch.test.ts` checks
they are still there.

- It imports from `./engine` (the extract) instead of the library's 900-line `../../engine`.
- `GlassViewSpec.onPainted(painted)` is a new callback:
  - `true` is sent after the frame is copied to the view's canvas;
  - `false` is sent when a resize clears the canvas, when the context is lost, and when a frame cannot be presented.

  Toggle hides its CSS switch only while the callback last said `true` (ruling S-1/S-2).
- On `webglcontextlost` every view's canvas is cleared. Upstream keeps the last picture, and that picture can show a state the switch no longer has (S-3).

## What it does not do here

Only the Switch is ported. The library's Checkbox and RangeSlider run on this same renderer and are not wired into osionos. Its Menu, Dropdown, Popover, Modal and Toast use the separate `engine.ts` and are not ported either.

## Updating

Copy the files from a newer upstream commit, then re-apply the changes listed above. Run
`tests/canvas/glass-switch.test.ts` and `tests/e2e/functional/glassSwitch.spec.mjs`, and change
the commit named here.
