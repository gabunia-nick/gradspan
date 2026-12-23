import { initialHistory, initialState } from './responsiveFixture.ts';
import { moveStop } from '../src/utils/gradient.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editorReducer, historyReducer, type EditorAction, type EditorState } from '../src/contexts/GradientsContext/reducer.ts';
import { breakpointAtWidth, resolveGradients, validateBreakpoint } from '../src/utils/breakpoint.ts';
import { responsiveStylesheet } from '../src/utils/gradient.ts';
import { GradientType, type GradientLayer } from '../src/types/gradient.ts';

const edit = (state: EditorState, ...actions: EditorAction[]) => actions.reduce(editorReducer, state);
const at = (state: EditorState, id: string) => resolveGradients(state.breakpoints, id);
const light = (state: EditorState, id: string) => at(state, id).find(layer => layer.id === 1)!;
const linearLayer = (id: number): GradientLayer => ({ id, name: `Layer ${id}`, visible: true, type: GradientType.LINEAR, angle: '90deg', stopColors: [
  { id: id + 1, color: '#000000', size: ['0%', '0%'] }, { id: id + 2, color: '#ffffff', size: ['100%', '100%'] },
] });

test('Breakpoints apply at their minimum width and preserve the preceding interval.', () => {
  for (const [width, expected] of [[1, 'base'], [639, 'base'], [640, 'medium'], [1023, 'medium'], [1024, 'wide'], [1920, 'wide']] as const) {
    assert.equal(breakpointAtWidth(initialState.breakpoints, width).id, expected, `Wrong breakpoint at ${width}px`);
  }
});

test('Unchanged properties cascade while explicit position and stop overrides remain independent.', () => {
  const state = edit(initialState,
    { type: 'change', id: 1, changes: { position: '25% 88%' } },
    { type: 'change-stop', id: 1, stopId: 2, changes: { size: ['10%', '0%'] } },
    { type: 'select-breakpoint', id: 'wide' },
    { type: 'change', id: 1, changes: { position: '25% 30%' } },
    { type: 'select-breakpoint', id: 'base' },
    { type: 'change', id: 1, changes: { position: '60% 70%' } },
    { type: 'change-stop', id: 1, stopId: 2, changes: { color: '#112233', size: ['0%', '20%'] } },
  );
  const base = light(state, 'base'), medium = light(state, 'medium'), wide = light(state, 'wide');
  assert.ok(base.type === GradientType.RADIAL && medium.type === GradientType.RADIAL && wide.type === GradientType.RADIAL);
  assert.equal(base.position, '60% 70%');
  assert.equal(medium.position, '25% 70%');
  assert.equal(wide.position, '25% 30%');
  assert.equal(medium.stopColors[0].color, '#112233');
  assert.deepEqual(medium.stopColors[0].size, ['10%', '20%']);
  assert.deepEqual(wide.stopColors[0].size, ['10%', '20%']);
});

test('Layer additions, removals, and ordering affect the current breakpoint and larger views.', () => {
  const state = edit(initialState,
    { type: 'add', gradient: linearLayer(20) },
    { type: 'sort', activeId: 20, overId: 5 },
    { type: 'remove', id: 1 },
    { type: 'select-breakpoint', id: 'base' },
    { type: 'add', gradient: linearLayer(30) },
  );
  assert.deepEqual(at(state, 'base').map(layer => layer.id), [30, 1, 5]);
  assert.deepEqual(at(state, 'medium').map(layer => layer.id), [5, 20, 30]);
  assert.deepEqual(at(state, 'wide').map(layer => layer.id), [5, 20, 30]);
  const removed = edit(state, { type: 'remove', id: 5 });
  assert.deepEqual(at(removed, 'wide').map(layer => layer.id), [20, 30]);
});

test('Duplicate or invalid thresholds are rejected and Base cannot be moved or removed.', () => {
  for (const width of [640, 0, -1, 200.5, 10001]) {
    assert.ok(validateBreakpoint(initialState.breakpoints, { name: 'Custom', minWidth: width }));
    assert.equal(editorReducer(initialState, { type: 'add-breakpoint', id: 'custom', definition: { name: 'Custom', minWidth: width } }), initialState);
  }
  assert.ok(validateBreakpoint(initialState.breakpoints, { name: ' ', minWidth: 800 }));
  assert.equal(editorReducer(initialState, { type: 'remove-breakpoint', id: 'base' }), initialState);
  assert.equal(editorReducer(initialState, { type: 'update-breakpoint', id: 'base', definition: { name: 'Base', minWidth: 100 } }), initialState);
  const valid = editorReducer(initialState, { type: 'add-breakpoint', id: 'custom', definition: { name: 'Custom', minWidth: 800 } });
  assert.deepEqual(valid.breakpoints.map(point => point.minWidth), [0, 640, 800, 1024]);
  assert.equal(breakpointAtWidth(valid.breakpoints, valid.previewWidth).id, 'custom');
  const smallest = edit(initialState, { type: 'add-breakpoint', id: 'tiny', definition: { name: 'Tiny', minWidth: 1 } }, { type: 'select-breakpoint', id: 'base' });
  assert.equal(smallest.previewWidth, 0);
  assert.equal(breakpointAtWidth(smallest.breakpoints, smallest.previewWidth).id, 'base');
});

test('Undo and redo restore a deleted breakpoint with its edits and new edits clear redo.', () => {
  let history = historyReducer(initialHistory, { type: 'change', id: 5, changes: { angle: '90deg' } });
  history = historyReducer(history, { type: 'remove-breakpoint', id: 'medium' });
  assert.ok(!history.present.breakpoints.some(point => point.id === 'medium'));
  history = historyReducer(history, { type: 'undo' });
  const foundation = at(history.present, 'medium').find(layer => layer.id === 5)!;
  assert.ok(foundation.type === GradientType.LINEAR);
  assert.equal(foundation.angle, '90deg');
  history = historyReducer(history, { type: 'redo' });
  assert.ok(!history.present.breakpoints.some(point => point.id === 'medium'));
  history = historyReducer(history, { type: 'undo' });
  history = historyReducer(history, { type: 'change', id: 5, changes: { angle: '180deg' } });
  const afterEdit = history.present;
  history = historyReducer(history, { type: 'redo' });
  assert.equal(history.present, afterEdit);
});

test('CSS exports sorted changed rules and explicitly clears a hidden composition.', () => {
  assert.ok(!responsiveStylesheet(initialState.breakpoints).includes('@media'));
  const state = edit(initialState,
    { type: 'change', id: 5, changes: { angle: '90deg' } },
    { type: 'select-breakpoint', id: 'wide' },
    { type: 'change', id: 1, changes: { visible: false } },
    { type: 'change', id: 5, changes: { visible: false } },
  );
  const css = responsiveStylesheet([...state.breakpoints].reverse());
  assert.ok(css.startsWith('.gradspan-gradient {'));
  assert.match(css, /@media \(min-width: 640px\)[\s\S]*linear-gradient\(90deg/);
  assert.match(css, /@media \(min-width: 1024px\) \{\n {2}\.gradspan-gradient \{\n {4}background-image: none;/);
  assert.ok(css.indexOf('min-width: 640px') < css.indexOf('min-width: 1024px'));
});

test('Moving a pixel band keeps its units and leaves unrelated endpoints alone.', () => {
  assert.deepEqual(moveStop(['20px', '40px'], 21), ['21px', '41px']);
  assert.deepEqual(moveStop(['20px', '40%'], 21), ['21px', '40%']);
});

test('Base cannot remove a different stop if Medium would have only one left.', () => {
  const base = edit(initialState, { type: 'remove-stop', id: 1, stopId: 2 }, { type: 'select-breakpoint', id: 'base' });
  const blocked = edit(base, { type: 'remove-stop', id: 1, stopId: 3 });
  assert.deepEqual(light(blocked, 'base').stopColors.map(stop => stop.id), [2, 3, 4]);
  const allowed = edit(base, { type: 'remove-stop', id: 1, stopId: 2 });
  assert.deepEqual(light(allowed, 'base').stopColors.map(stop => stop.id), [3, 4]);
});

test('Deleting a breakpoint that supplied an extra stop keeps two stops at Wide.', () => {
  const state = edit(initialState, { type: 'select-breakpoint', id: 'base' }, { type: 'remove-stop', id: 1, stopId: 2 },
    { type: 'select-breakpoint', id: 'medium' }, { type: 'add-stop', id: 1, stop: { id: 30, color: '#ffff00', size: ['90%', '90%'] } },
    { type: 'select-breakpoint', id: 'wide' }, { type: 'remove-stop', id: 1, stopId: 3 }, { type: 'remove-breakpoint', id: 'medium' });
  assert.deepEqual(light(state, 'wide').stopColors.map(stop => stop.id), [3, 4]);
});

test('Renaming Medium preserves a custom preview width.', () => {
  const state = edit(initialState, { type: 'resize-preview', width: 900 },
    { type: 'update-breakpoint', id: 'medium', definition: { name: 'Tablet', minWidth: 640 } });
  assert.equal(state.previewWidth, 900);
});

const drag = () => {
  let history = historyReducer(initialHistory, { type: 'begin-edit' });
  for (const x of [30, 40, 50]) history = historyReducer(history, { type: 'change', id: 1, changes: { position: x + '% 88%' } });
  return historyReducer(history, { type: 'end-edit' });
};

test('One undo reverses an entire drag and redo restores its final position.', () => {
  const undone = historyReducer(drag(), { type: 'undo' });
  assert.deepEqual(light(undone.present, 'medium'), light(initialState, 'medium'));
  assert.match(responsiveStylesheet(historyReducer(undone, { type: 'redo' }).present.breakpoints), /at 50% 88%/);
});

test('Canceling a live edit restores inheritance and preserves redo.', () => {
  let history = historyReducer(drag(), { type: 'undo' });
  history = historyReducer(history, { type: 'begin-edit' });
  history = historyReducer(history, { type: 'change', id: 1, changes: { position: '60% 88%' } });
  history = historyReducer(history, { type: 'cancel-edit' });
  assert.doesNotMatch(responsiveStylesheet(history.present.breakpoints), /@media/);
  assert.match(responsiveStylesheet(historyReducer(history, { type: 'redo' }).present.breakpoints), /at 50% 88%/);
});
