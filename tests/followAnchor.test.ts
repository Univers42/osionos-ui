import assert from 'node:assert/strict';
import test from 'node:test';

import { followAnchor } from '../src/hooks/followAnchor.ts';

/** A frame clock the test advances by hand. */
function manualFrames() {
  let queued: (() => void) | null = null;
  return {
    request: (callback: () => void) => { queued = callback; return 1; },
    cancel: () => { queued = null; },
    step: () => { const run = queued; queued = null; run?.(); },
    get pending() { return queued !== null; },
  };
}

test('followAnchor places once, then again only when the measured geometry changes', () => {
  const frames = manualFrames();
  let geometry = 'anchor at 100';
  let placed = 0;
  followAnchor(() => geometry, () => { placed += 1; }, frames);
  frames.step();
  frames.step();
  assert.equal(placed, 1, 'a still anchor is placed once');
  geometry = 'anchor at 0'; // the page slid in under the open popover
  frames.step();
  assert.equal(placed, 2, 'a moving anchor is followed on the next frame');
});

test('followAnchor waits while nothing is mounted, and stops when told', () => {
  const frames = manualFrames();
  let geometry: string | null = null;
  let placed = 0;
  const stop = followAnchor(() => geometry, () => { placed += 1; }, frames);
  frames.step();
  assert.equal(placed, 0, 'no anchor or panel yet: nothing to place');
  geometry = 'mounted';
  frames.step();
  assert.equal(placed, 1);
  stop();
  assert.equal(frames.pending, false, 'stopping cancels the next frame');
});
