import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GradientStopColor } from '../src/types/gradient.ts';
import { handleRows, offsetStop, stopRamp } from '../src/utils/stopRamp.ts';

const units = { '%': 100, px: 200, em: 10, rem: 12.5, vw: 20, vh: 25 };
const stop = (from: string, to = ''): GradientStopColor => ({ color: '#123456', size: [from, to] });

test('Negative and extended stops share a scale with the painted colors without rounding fractional positions.', () => {
  const { handles, cssStops } = stopRamp([stop('-25%'), stop('99.65%'), stop('100.35%'), stop('125%')], units);
  assert.deepEqual(handles.map(handle => handle.value), [-25, 99.65, 100.35, 125]);
  assert.deepEqual(handles.map(handle => Number(handle.percent.toFixed(4))), [0, 83.1, 83.5667, 100]);
  assert.deepEqual(cssStops.map(item => item.size[0]), ['0%', '83.1%', '83.566667%', '100%']);
});

test('Mixed lengths and omitted stops use the space between the previous band and the next color.', () => {
  const { handles, cssStops } = stopRamp([stop('20px', '4em'), stop(''), stop('12vw')], units);
  assert.deepEqual(handles.map(handle => handle.percent), [10, 50, 60]);
  assert.deepEqual(cssStops.map(item => item.size), [['10%', '40%'], ['50%', ''], ['60%', '']]);
});

test('An implicit first stop stays at zero when the end of a solid band extends the ramp.', () => {
  const { handles, cssStops } = stopRamp([stop(''), stop('60%', '150%')], units);
  assert.deepEqual(handles.map(handle => handle.percent), [0, 40]);
  assert.deepEqual(cssStops[1].size, ['40%', '100%']);
});

test('Dragging the last stop inward keeps the starting scale until release.', () => {
  const { handles } = stopRamp([stop('0%'), stop('110%')], units, { min: 0, max: 125 });
  assert.equal(handles[1].percent, 88);
});

test('Crowded handles have separate targets while distant handles share the track.', () => {
  const rows = handleRows([120, 93, 119.5, 120, 120.5]);
  assert.equal(new Set([rows[0], rows[2], rows[3], rows[4]]).size, 4);
  assert.equal(rows[1], rows[2]);
});

test('Fine movement preserves fractional band widths and the units of single stops.', () => {
  assert.deepEqual(offsetStop(['99.65%', '100.35%'], 99.65, 0.01), ['99.66%', '100.36%']);
  assert.deepEqual(offsetStop(['', '2.5rem'], 2.5, -0.125), ['', '2.375rem']);
  assert.deepEqual(offsetStop(['', ''], 50, 0), ['', '']);
});
