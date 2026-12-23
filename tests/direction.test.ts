import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialHistory, editorReducer, historyReducer } from '../src/contexts/GradientsContext/reducer.ts';
import { breakpointAtSize, previewSizeFor, resolveGradientsAtSize } from '../src/utils/breakpoint.ts';
import { gradientsToCss, responsiveStylesheet } from '../src/utils/gradient.ts';
import { resolveSizingAtSize } from '../src/utils/sizing.ts';
import { baseState as initialState, initialState as mobile } from './responsiveFixture.ts';

const desktop = { type: 'set-direction', desktop: true } as const;

test('Desktop first starts with Base and cascades from larger widths down to exclusive upper bounds.', () => {
  let state = editorReducer(initialState, desktop);
  assert.equal(state.previewWidth, initialState.previewWidth);
  assert.equal(state.previewHeight, initialState.previewHeight);
  assert.equal(responsiveStylesheet(state.breakpoints), responsiveStylesheet(initialState.breakpoints));
  for (const width of [640,1024]) {
    state = editorReducer(state, { type: 'add-breakpoint', id: String(width), definition: { name: String(width), minWidth: width } });
    assert.equal(breakpointAtSize(state.breakpoints, state.previewWidth, state.previewHeight).id, String(width));
  }
  const points = state.breakpoints;
  assert.deepEqual([639,640,1023,1024].map(width => breakpointAtSize(points,width,500).id), ['640','1024','1024','base']);
  state = editorReducer(state, { type: 'change', id: 5, changes: { visible: false } });
  assert.match(responsiveStylesheet(state.breakpoints), /@media \(width < 1024px\)/);
  assert.deepEqual([639,1023,1024].map(w => resolveGradientsAtSize(state.breakpoints,w,500).find(l => l.id === 5)?.visible), [false,false,true]);
});

test('Switching direction preserves breakpoint names even when they match former suggestions.', () => {
  const switched = editorReducer(mobile, desktop);
  assert.deepEqual(switched.breakpoints.map(point => [point.minWidth, point.name]), [
    [0, 'Base'], [1024, 'Wide'], [640, 'Medium'],
  ]);
});

test('Switching direction preserves widths, layer order, visibility, stop colors and responsive sizing through undo and redo.', () => {
  let state = editorReducer(mobile, { type: 'change-stop', id: 1, stopId: 2, changes: { color: '#abcdef' } });
  state = editorReducer(state, { type: 'size-composition', changes: { mode: 'cover' } });
  state = editorReducer(state, { type: 'select-breakpoint', id: 'wide' });
  state = editorReducer(state, { type: 'remove', id: 5 });
  const switched = historyReducer({ ...initialHistory, present: state }, desktop);
  assert.equal(switched.present.previewWidth, state.previewWidth);
  for (const width of [390,639,640,1023,1024,1440]) {
    const view = (s: typeof state) => [gradientsToCss(resolveGradientsAtSize(s.breakpoints,width,600)),resolveSizingAtSize(s.breakpoints,width,600)];
    assert.deepEqual(view(switched.present),view(state));
  }
  const undo = historyReducer(switched, { type: 'undo' });
  assert.deepEqual(undo.present,state);
  assert.deepEqual(historyReducer(undo, { type: 'redo' }).present,switched.present);
});

test('Combined edits survive both conversions at each corner of a width and height intersection.', () => {
  let state = editorReducer(initialState, { type: 'add-breakpoint', id: 'combined', definition: { name: 'Corner', minWidth: 640, minHeight: 800 } });
  state = editorReducer(state, { type: 'change', id: 5, changes: { visible: false } });
  const reversed = editorReducer(state, desktop);
  const restored = editorReducer(reversed, { type: 'set-direction', desktop: false });
  for (const { breakpoints } of [reversed, restored]) {
    for (const w of [639,640]) for (const h of [799,800]) {
      assert.equal(resolveGradientsAtSize(breakpoints,w,h).find(l => l.id === 5)?.visible, w < 640 || h < 800);
    }
    for (const point of breakpoints) {
      const size = previewSizeFor(breakpoints,point.id);
      assert.equal(breakpointAtSize(breakpoints,size.previewWidth,size.previewHeight).id,point.id);
    }
  }
  assert.match(responsiveStylesheet(reversed.breakpoints), /\(height < 800px\)/);
});
