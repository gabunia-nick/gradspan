import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hsl, opacity, rgb, withHsl, withOpacity, withRgb } from '../src/utils/color.ts';

test('Opacity keeps the color channels at transparent, half and full opacity.', () => {
  assert.equal(withOpacity('#1a2b3c', 0), '#1a2b3c00');
  assert.equal(withOpacity('#1a2b3c00', 50), '#1a2b3c80');
  assert.equal(withOpacity('#1a2b3c80', 100), '#1a2b3c');
});

test('Editing RGB or HSL preserves the exact alpha byte, even at zero opacity.', () => {
  assert.equal(withRgb('#abcdef00', [255, 0, 16]), '#ff001000');
  assert.equal(withHsl('#ff000081', [120, 100, 50]), '#00ff0081');
  assert.equal(withHsl('#ff000081', [360, 100, 50]), '#ff000081');
  for (const color of ['#ffffff', '#00000000', '#88888842', '#668cdeae', '#f3238180', '#0f813500'] as const) {
    assert.equal(withHsl(color, hsl(color)), color);
    assert.equal(withRgb(color, rgb(color)), color);
    assert.equal(withOpacity(color, opacity(color)), color);
  }
});
