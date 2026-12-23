import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editorReducer, historyReducer, initialHistory, initialState } from '../src/contexts/GradientsContext/reducer.ts';
import { resolveGradientsAtSize } from '../src/utils/breakpoint.ts';
import { responsiveStylesheet } from '../src/utils/gradient.ts';
import { resolveSizingAtSize } from '../src/utils/sizing.ts';

test('New replaces a responsive composition with an empty Base and a single undo restores the design.', () => {
  const responsive = historyReducer(initialHistory, { type: 'add-breakpoint', id: 'tablet', definition: { name: 'Tablet', minWidth: 640 } });
  const edited = historyReducer(responsive, { type: 'size-composition', changes: { mode: 'cover' } });
  const fresh = historyReducer(edited, { type: 'new-composition' });
  const { breakpoints, previewWidth, previewHeight } = fresh.present;
  assert.deepEqual([previewWidth, previewHeight], [390, 640]);
  assert.deepEqual(breakpoints.map(point => point.id), ['base']);
  assert.equal(resolveSizingAtSize(breakpoints, 1440, 900).mode, 'fill');
  assert.deepEqual(resolveGradientsAtSize(breakpoints, 1440, 900), []);
  const restored = historyReducer(fresh, { type: 'undo' });
  assert.deepEqual(restored.present, edited.present);
  assert.deepEqual(historyReducer(restored, { type: 'redo' }).present, fresh.present);
});

test('Wide edits apply to every size until a breakpoint is added.', () => {
  for (const start of [initialState, editorReducer(initialState, { type: 'new-composition' })]) {
    const wide = editorReducer(start, { type: 'resize-preview', width: 1440 });
    const layer = { ...resolveGradientsAtSize(initialState.breakpoints, 390, 640)[0], id: 99 };
    const edited = editorReducer(wide, { type: 'add', gradient: layer });
    assert.ok(resolveGradientsAtSize(edited.breakpoints, 320, 480).some(item => item.id === 99));
    assert.doesNotMatch(responsiveStylesheet(edited.breakpoints), /@media/);
    const tablet = editorReducer(edited, { type: 'add-breakpoint', id: 'tablet', definition: { name: 'Tablet', minWidth: 640 } });
    const hidden = editorReducer(tablet, { type: 'change', id: 99, changes: { visible: false } });
    const visible = (width: number) => resolveGradientsAtSize(hidden.breakpoints, width, 480).find(item => item.id === 99)?.visible;
    assert.equal(visible(639), true);
    assert.equal(visible(640), false);
    assert.match(responsiveStylesheet(hidden.breakpoints), /@media \(min-width: 640px\)/);
  }
});
