// The library's switch in its own design units (Univers42/liquid-glass, controls/Switch.tsx): a
// 60-tall track 137 long under a 51-tall frosted pill 81 wide. Under the Liquid Glass material
// Toggle lays the CSS switch out with these too, so the canvas that takes its place moves no box.
export const SWITCH = { trackW: 137, trackH: 60, knobW: 81, knobH: 51 } as const;

export interface SwitchShape {
  width: number;
  height: number;
  knobWidth: number;
  knobHeight: number;
  /** Between the knob and the track's edge, all round. */
  pad: number;
  /** How far the knob slides from off to on. */
  travel: number;
}

/** The switch's CSS boxes at `height` px. The track's length rounds to a whole pixel and the knob
 *  follows it, as the painter's does. */
export function switchShape(height: number): SwitchShape {
  const unit = height / SWITCH.trackH;
  const width = Math.round(SWITCH.trackW * unit);
  const knobWidth = (SWITCH.knobW * width) / SWITCH.trackW;
  const knobHeight = SWITCH.knobH * unit;
  const pad = (height - knobHeight) / 2;
  return { width, height, knobWidth, knobHeight, pad, travel: width - knobWidth - pad * 2 };
}
