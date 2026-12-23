import assert from 'node:assert/strict';
import { test } from 'node:test';
import { movePosition, positionPixels } from '../src/utils/position.ts';

const view = { width: 800, height: 640, fontSize: 16, rootFontSize: 16 };

test('Moving a mixed percentage and pixel origin preserves its units and stationary axes.', () => {
  assert.equal(movePosition('25% 100px', 80, 32, view), '35% 132px');
  assert.equal(movePosition('25.00% 100px', 0, 32, view), '25.00% 132px');
  assert.equal(movePosition('25% 100.0px', 80, 0, view), '35% 100.0px');
});

test('Relative position units resolve against the preview and remain intact when moved.', () => {
  for (const [value, axis, expected] of [['2em', 0, 32], ['2rem', 1, 32], ['10vw', 1, 80], ['10vh', 0, 64]] as const) {
    assert.equal(positionPixels(value, axis, view), expected);
  }
  assert.equal(movePosition('2em 3rem', 16, 32, view), '3em 5rem');
  assert.equal(movePosition('10vh 10vw', 64, 80, view), '20vh 20vw');
});

test('Origins beyond the preview edges remain valid and can be dragged back.', () => {
  assert.equal(positionPixels('-20%', 0, view), -160);
  assert.equal(positionPixels('120%', 1, view), 768);
  assert.equal(movePosition('-20% 120%', 80, -64, view), '-10% 110%');
  assert.equal(movePosition('0% 100%', -80, 64, view), '-10% 110%');
});
