import assert from 'node:assert/strict';
import test from 'node:test';

import {
  clampTriggerAlignedMenuPosition,
  clampTriggerSideMenuPosition,
  clampViewportMenuPosition,
  floatingBoundary,
} from '../src/hooks/viewportPosition.ts';

const g = globalThis as unknown as Record<string, unknown>;

// The app publishes its chrome as CSS custom properties on <html>; the stub plays that role.
function withChrome(vars: Record<string, string>, width: number, height: number, run: () => void) {
  const saved = { innerWidth: g.innerWidth, innerHeight: g.innerHeight, document: g.document, getComputedStyle: g.getComputedStyle };
  g.innerWidth = width;
  g.innerHeight = height;
  g.document = { documentElement: {} };
  g.getComputedStyle = () => ({ getPropertyValue: (name: string) => vars[name] ?? '' });
  try { run(); } finally { Object.assign(g, saved); }
}

const MENUBAR = { '--osio-float-inset-top': ' 40px' };

test('no published chrome leaves the boundary at the viewport minus the margin', () => {
  withChrome({}, 1440, 900, () => {
    assert.deepEqual(floatingBoundary(12), { top: 12, right: 1428, bottom: 888, left: 12 });
  });
});

test('a published menubar inset moves the top edge below it', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    assert.equal(floatingBoundary(12).top, 52);
  });
});

test('an unparseable inset counts as zero', () => {
  withChrome({ '--osio-float-inset-bottom': 'calc(56px + env(x))' }, 390, 844, () => {
    assert.equal(floatingBoundary(12).bottom, 832);
  });
});

test('a side menu taller than either side stays on its trigger and scrolls in the larger side', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    const pos = clampTriggerSideMenuPosition({ top: 357, bottom: 397, left: 4, right: 44 }, { width: 240, height: 748 });
    assert.equal(pos.top, 357);
    assert.equal(pos.maxHeight, 888 - 357);
  });
});

test('a side menu near the bottom grows upward from the trigger bottom, under the menubar', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    const pos = clampTriggerSideMenuPosition({ top: 800, bottom: 840, left: 4, right: 44 }, { width: 240, height: 1200 });
    assert.equal(pos.origin, 'left bottom');
    assert.equal(pos.maxHeight, 840 - 52);
    assert.equal(pos.top, 52);
  });
});

test('a side menu that fits keeps its trigger alignment', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    const pos = clampTriggerSideMenuPosition({ top: 357, bottom: 397, left: 4, right: 44 }, { width: 240, height: 300 });
    assert.equal(pos.top, 357);
    assert.equal(pos.left, 50);
  });
});

test('an aligned menu taller than the room below stays on its trigger and scrolls to the boundary', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    const pos = clampTriggerAlignedMenuPosition({ top: 55, bottom: 83, left: 277, right: 301 }, { width: 300, height: 820 }, { align: 'start' });
    assert.equal(pos.top, 89);
    assert.equal(pos.left, 277);
    assert.equal(pos.maxHeight, 888 - 89);
  });
});

test('an aligned menu with no room below flips above its trigger', () => {
  withChrome(MENUBAR, 1440, 900, () => {
    const pos = clampTriggerAlignedMenuPosition({ top: 800, bottom: 828, left: 100, right: 200 }, { width: 200, height: 300 });
    assert.equal(pos.top, 800 - 6 - 300);
  });
});

test('a context menu cannot open over the bottom navigation', () => {
  withChrome({ '--osio-float-inset-bottom': '56px' }, 390, 844, () => {
    const pos = clampViewportMenuPosition(10, 800, { width: 200, maxHeight: 300 });
    assert.ok(pos.top + pos.maxHeight <= 844 - 56 - 12);
  });
});
