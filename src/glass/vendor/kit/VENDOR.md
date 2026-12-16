# Vendored: Univers42/liquid-glass engine

The library's main WebGL2 engine and its React layer, copied from
`github.com/Univers42/liquid-glass` at commit `4fe6b2c`, MIT (see `../LICENSE`).
`../../GlassBody.tsx` uses `GlassLayer` to paint an osionos control's body in glass. This is a
second renderer beside the controls renderer in `../` (the Switch): the two share no code and
each keeps one WebGL2 context for the whole page.

| file | upstream path (`src/components/liquid-glass/`) | changed |
|---|---|---|
| `engine.ts` | `engine.ts` | P4, P5, P11, P14, P16, P17, P18, P20 |
| `glass-layer.tsx` | `glass-layer.tsx` | P1, P2, P6 |
| `dom-snapshot.ts` | `dom-snapshot.ts` | one `let` split for `prefer-const` |
| `glass-popup.tsx` | `glass-popup.tsx` | P7, P8, P9, P10, P12, P13, P15 (in its stylesheet, the app's `liquid-glass-popup.css`), P17, P18, P19; two comma statements written as blocks for `no-unused-expressions` |

Every file also starts with one line naming this origin. Upstream's `glass-lens.tsx` (segmented
controls) is not copied: nothing here uses it.

## osionos changes

Each carries an `osionos P<n>` comment in the file, and `tests/canvas/glass-kit.test.ts` pins
each one (ruling "glass kit 2", 2026-12-14, conditions G2-3 to G2-7; P6 was added while building).

- **P1, the sampling mark** (`glass-layer.tsx`). The layer reads the host's own fill "with the
  glass briefly lifted" and refuses a host whose computed `background-image` is not `none`.
  osionos's material dresses every Button in a gradient, so upstream painted none of them. The
  read is now marked `data-glass-sampling` on the host, and the material sheet's rules step aside
  for `[data-glass-ready], [data-glass-sampling]`: the engine reads the plain fill, and everyone
  else sees the material's CSS body until the first glass frame.
- **P2, no injected stylesheet** (`glass-layer.tsx`). Upstream's `GlassStyles` rendered
  `GLASS_CSS` in a `<style href precedence>`; the component and its render in `GlassLayer` are
  removed. The rules the glass relies on are in `src/app/styles/liquid-glass-controls.css`.
- **P3, this app's defaults**: no change in these files. `GlassBody` passes `pull={false}`,
  `swell={false}` and `optics={{ cursorLight: false, shadow: 0 }}`.
- **P4, cohesion off** (`engine.ts`, `COHESION.on`). Upstream melts glass buttons that sit close
  into one shape, for every button on the page; a row of osionos Buttons must stay separate.
- **P5, one engine per page** (`engine.ts`, the `webglcontextlost` handler). The engine never
  removes a listener or an observer. Upstream forgot the engine on a lost context, so the next
  glass built a second one and added all of them again. Here a lost context leaves the engine
  `null` for the life of the page: the controls keep their CSS bodies until a reload.
- **P6, a press lights the glass only under darker text** (`glass-layer.tsx`, `pointerLight`).
  Upstream mixes every glass towards white while it is held (`LIGHT` in `engine.ts`: by 0.30 on a
  light page, 0.16 on a dark one). Under a label lighter than the fill that takes the label's
  contrast away: a white label on a light-theme primary Button fell from 7.05:1 to 3.92:1 held
  (measured from pictures), and the model puts it under 4.5:1 on 20 of the 23 light token sets.
  The layer now compares the host's text colour with the fill it has just sampled and lets the
  light in only when the text is the darker of the two. Under lighter text a press still deepens
  the bevel.
- **P7, the popup injects no stylesheet** (`glass-popup.tsx`; ruling "glass kit 4", G4-3/G4-4).
  Upstream's `GlassStyles` and the `<style href precedence>` that `GlassPopupAnchor` rendered are
  gone, with the `LETTER` timings; their CSS, expanded, is `src/app/styles/liquid-glass-popup.css`,
  whose frosted fallback (`data-glass-off`) takes the app's overlay tokens.
- **P8, the jolt after an open rests sooner** (`glass-popup.tsx`, `thrown` and the two recoil
  rest checks). Upstream steps the jolt in 1/128 and rests it below 0.006: on the app's popover it
  drew 171 frames in the 5 s after an open, 129 of them after the first second, a tail no one
  sees. P8 steps it in 1/32 (a tenth of a pixel) and rests it below half a step: 111 frames, 69
  after the first second, ~2 per 250 ms after 1.5 s, and none after ~4.4 s (pinned by
  `tests/e2e/functional/glassPopover.spec.mjs`).
- **P9, a denser card** (`glass-popup.tsx`, `CARD`). Upstream's card is 60 % tint over a 10.25
  blur: the title bar's File menu, open over the sidebar, let the words under it read through its
  rows (pictures, K4-2). The app's card is 82 % (78 % dark) over a 16 blur.
- **P10, a growing popup moves on a key too** (`glass-popup.tsx`, the anchor's `step`, and a
  `keys: 'snap' | 'play'` option on `useGlassPopup`). Upstream snaps every popup opened or shut
  from the keyboard. The owner asked that ⌘K and Escape show the launcher's motion too
  (2026-12-15): a `grow` popup, or one asking `keys: 'play'` (the launcher, which now swells out
  of the header pill like the library's Select), moves on a key. Menus and Dropdown still snap.
  Reduced motion still snaps.
- **P11, typing comes first** (`engine.ts`, `frame`). A frame in which text was typed (an `input`
  event) draws no glass; the next one does, and never two in a row. On software GL a glass frame
  is a 55-80 ms task, and a key echoed behind one read 140 ms against 15 ms for the CSS look
  (launcher perf spec, G4-18i-2, 2026-12-15). On a GPU it costs the glass one frame of lag.
- `dom-snapshot.ts`: `let [a, b, c, d]` became `let [a, b]` and `const [, , c, d]`.

- **P12, a still list** (`glass-popup.tsx`, the morph's list ride). A list marked `data-glass-still`
  is not zoomed or carried with the morphing glass: it stays where it ends and is only cut to the
  glass, so the expanding glass uncovers it. The launcher needs it: its input row stays on the pill,
  and a list riding up from the pill would slide over it.
- **P13, a morphing canvas follows the glass, not the panel** (`glass-popup.tsx`, the panel lens
  box). Upstream sizes the surface's canvas to the union of the control and the panel's layout box.
  The one-bar launcher's panel stands at its final height from the first frame (its rows render with
  the keystroke that expands it), so the first expand frame rendered and uploaded a full-height
  (≈633×753) texture before the glass had left the pill: open p95 read 163 ms against 117 ms for the
  old click-open, whose empty-query panel was short (launcher perf, G4-18i-1, 2026-12-15). For a
  morph the box now follows the glass's own shape — pill-sized on the first frame, growing with the
  morph — so the first painted frame is cheap (open p95 ≈ 88 ms) and the picture is re-taken as the
  shape grows. At rest the shape is the panel, so the settled canvas is unchanged. Only `morph`
  (the launcher) is affected; `stretch` and `grow` keep the panel-sized box.
- **P14, a menu's rows are readable at once** (`engine.ts`, `GOOEY`: `openSpeed` 11 → 16,
  `itemsAt` 0.85 → 0.05, `itemsGap` 0.06 → 0.01, `itemsFade` 0.22 → 0.06). Upstream holds the list
  until the panel is 85 % open and then queues the rows 60 ms apart: on the owner's Mac (ASAP Local
  0.6.83, liquid glass, View, 13 rows) the first row was readable 505 ms after the click and the
  last one at 993 ms (measured per animation frame in the page, 2026-12-16), which read as "the
  panels are slow to appear". The rows now start as the panel leaves the trigger and are cut to the
  growing glass, so they come up inside it. The app's `tests/e2e/perf/titleMenuReveal.perf.spec.mjs`
  holds the budget (first row ≤ 225 ms, last row ≤ 375 ms, medians on software GL, which
  ran 1.5× the Mac's times before the change: 760 ms against 505 ms). Every `stretch`
  popup is affected (menus, selects, context menus); `morph` and `grow` have their own tunes.

- **P15, a row waits for the glass** (the app's `src/app/styles/liquid-glass-popup.css`, the item
  reveal rule). Upstream's rule divides by `var(--glass-gap)` and `var(--glass-fade)` with no
  fallback, and the engine writes both only on its first frame. Before that the calc is invalid
  and an item's opacity falls back to 1. A title menu is its own `role=menu`, so the list rule
  never hides its rows. On the installed 0.6.88 (Linux, software GL), the View menu's rows were
  fully drawn with no glass for the 5 s the first open took to fetch the popup chunk and start the
  engine (opacity sampled per animation frame, 2026-12-16). With a fallback of 1 an item waits at
  opacity 0. `GlassPopupProvider` now fetches the chunk once the app is idle. A chunk that fails
  to load marks the panel `data-glass-off`, so its rows show on the CSS overlay instead of staying
  hidden.

- **P16, motion keeps real time on slow frames** (`engine.ts`, `CLOCK.maxStep`, the two frame
  loops). Upstream caps a frame's step of time at 1/30 s. A glass frame on software GL takes
  55-80 ms (P11), so every spring there ran at about half speed or less: the motion did not drop
  frames, it played in slow motion. `stepSpring` solves each spring exactly, so one long step
  lands where many short ones would (`tests/canvas/glass-morph.test.ts`). The cap is now 1/10 s.
  It is kept, not removed: a stall of a second must not skip a whole opening. Scope: this
  engine's two loops only, so every glass this kit draws (Buttons, popups, menus, the launcher),
  on frames later than 33 ms; below that nothing changes. The Switch and the Slider run on the
  older renderer's own loop (`../runtime.ts`, the `1 / 30` cap in its frame), which is not
  changed: the two renderers keep different clocks on slow frames (ruling "glass kit 5", K5-1).
  What gets coarser on a late frame: the eased values that are not springs
  (`x += (to - x) * min(1, dt * k)`) and the linear countdowns (`LIST_OUT` 0.07 s, `closeFade`
  0.12 s) can finish in one frame, and a queue of rows can show several rows at once.
- **P17, a morph is one rounded box that grows where it is** (`engine.ts`, `MORPH.round` 0, new,
  `MORPH.drop` 60 → 0 and `MORPH.kick` 8 → 0; `glass-popup.tsx`, the morph's corner). Upstream keeps the surface "round all the way"
  while it grows: its ends are half circles as tall as it is. The launcher's surface is 500 px
  wide, so it passed through a dome, opening and closing (frames of 0.6.89, 2026-12-16). With
  `round` 0 the corner goes from the control's own to the surface's, the shape one rounded box
  throughout: Apple's matched-geometry morph ("Applying Liquid Glass to custom views",
  `glassEffectID`). `round` 1 is upstream's shape. `drop` 0: the search field sits at the top of
  the window, and carried 60 px up its glass left the window. `kick` 0: the field is not thrown
  at a key, so its top edge holds still while it opens (K5-5). With no drop to make, the drop's
  spring is put at its end at once (`glass-popup.tsx`, `advance`): left running it kept an
  arrived morph "moving", and its box published (P19), for the whole of its soft fall.
- **P18, the label is back while the glass lands** (`engine.ts`, `MORPH.labelBack` 0.3, new, and
  `MORPH.closeSpeed` 14 → 20;
  `glass-popup.tsx`, `carry` and `stepSwell`). Upstream brings a morphing control's label back
  once the surface is all the way in (0.4 % out). A soft close lands on a critically damped spring
  (`closeSpeed` 14): 30 % out at 0.17 s, 0.4 % out at 0.55 s, and the content is gone at 0.12 s,
  so the control stood empty for about 0.4 s. The label now starts when the surface is 30 % out.
  0 is upstream. `closeSpeed` 14 → 20: at 14 the close needs 0.55 s, and the panel is taken away
  600 ms after it starts whatever the glass has done (`SETTLE_CEILING_MS`,
  `atoms/glassPopupSlot.ts`), so a late frame cut it; at 20 the glass is back in after 0.39 s
  and the label starts at 0.12 s, as the content finishes going (K5-10).
- **P19, the morph's box is published** (`glass-popup.tsx`, `carry`): `--glass-box-top`,
  `-right`, `-bottom`, `-left` (insets of the content's box) and `--glass-box-round`, on the
  content, on every frame of a morph, removed the moment the morph is at rest (in the
  step that finds it settled, not in a later draw: none may come). The launcher cuts its panel to them
  (`src/app/styles/launcher.css`). It used to cut by `--glass-out`, the content's fade, which runs
  on the slow spring: for most of the way out a straight CSS edge hid the glass's own.
- **P20, the glass stays glass on the way** (`engine.ts`, `MORPH.frostFrom` 0 → 0.15, `frostTo`
  0.05 → 0.75). Upstream swaps the control's clear glass for the card's in the first 5 % of the
  follow, so what travelled was the card. The surface now grows as clear glass and takes the card
  as its content comes into focus: `frostTo` is `contentFade` (0.75), so the text is never fully
  in over a card that is not (K5-2). At rest nothing changes: the card of P9.

## What it does not do here

Only `GlassLayer` is used, through `GlassBody`, with `pull` and `swell` off (the library swells a
glass by scaling its host), the cursor light off and no drop shadow. Clear glass over the page
(`dom-snapshot.ts`) is vendored because the layer imports it; no osionos control asks for it yet.

## Updating

Copy the three files from a newer upstream commit, re-apply the changes above, run
`tests/canvas/glass-kit.test.ts` and `tests/e2e/functional/glassButton.spec.mjs`, and change the
commit named here and in each file's first line.
