import assert from 'node:assert/strict';
import test from 'node:test';

import { modalOverlayClass, modalPanelClass } from '../src/primitives/modalLayout.ts';

// The strings Modal.tsx rendered before placement/panelClassName existed (d000c0f).
const OVERLAY_BEFORE =
  'fixed inset-0 z-[var(--osio-z-modal)] flex items-center justify-center bg-[var(--osio-overlay)] px-4 py-6 animate-[osio-overlay-in_var(--osio-dur-base)_var(--osio-ease-standard)]';
const PANEL_BEFORE_MD =
  'w-full overflow-hidden rounded-[var(--osio-overlay-radius)] border border-[var(--osio-overlay-border)] bg-[var(--osio-overlay-bg)] shadow-[var(--osio-e4)] outline-none animate-[osio-modal-in_var(--osio-dur-base)_var(--osio-ease-emphasized)] max-w-2xl';

test('defaults render byte-identical classes', () => {
  assert.equal(modalOverlayClass(), OVERLAY_BEFORE);
  assert.equal(modalOverlayClass('center'), OVERLAY_BEFORE);
  assert.equal(modalPanelClass('md'), PANEL_BEFORE_MD);
  assert.ok(modalPanelClass('full').endsWith('h-[calc(100vh-32px)] max-w-[calc(100vw-32px)]'));
});

test('top placement anchors the panel at 18vh instead of centring it', () => {
  const overlay = modalOverlayClass('top');
  assert.match(overlay, /\bitems-start\b/);
  assert.match(overlay, /\bpt-\[18vh\]/);
  assert.doesNotMatch(overlay, /\bitems-center\b|\bpy-6\b/);
});

test('panelClassName replaces the size width and the entry animation, keeps the surface', () => {
  const panel = modalPanelClass('md', 'max-w-[680px] my-launcher');
  assert.ok(panel.endsWith('outline-none max-w-[680px] my-launcher'));
  assert.doesNotMatch(panel, /max-w-2xl|osio-modal-in/);
  assert.match(panel, /bg-\[var\(--osio-overlay-bg\)\]/);
});
