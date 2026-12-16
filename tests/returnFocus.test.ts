import assert from 'node:assert/strict';
import test from 'node:test';

import { FOCUS_RETURNED, returnFocus } from '../src/shared/returnFocus.ts';

/**
 * A focused cross-origin frame keeps its own body active, so the frame's owner
 * needs a signal to put the caret back inside (asap #284). Fakes stand in for
 * elements: the primitive only reads tagName and calls focus/dispatchEvent.
 */

function fake(tagName: string) {
  const calls: unknown[] = [];
  return {
    calls,
    element: {
      tagName,
      focus: (options?: FocusOptions) => { calls.push(options); },
      dispatchEvent: (event: Event) => { calls.push(event.type); return true; },
    } as unknown as HTMLElement,
  };
}

test('a frame is focused without scrolling, then told once that focus came back', () => {
  const frame = fake('IFRAME');
  returnFocus(frame.element);
  assert.deepEqual(frame.calls, [{ preventScroll: true }, FOCUS_RETURNED]);
});

test('any other element is only focused', () => {
  for (const tag of ['BUTTON', 'INPUT', 'DIV']) {
    const element = fake(tag);
    returnFocus(element.element);
    assert.deepEqual(element.calls, [{ preventScroll: true }]);
  }
});
