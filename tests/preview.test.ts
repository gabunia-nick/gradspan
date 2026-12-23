import assert from 'node:assert/strict';
import { test } from 'node:test';
import { previewScale } from '../src/utils/preview.ts';

const viewport = { width: 960, height: 640 };
const available = { width: 1200, height: 600 };

test('Fit shows the whole composition and can enlarge it to use the available space.', () => {
  assert.equal(previewScale('fit', viewport, available), .9375);
  assert.equal(previewScale('fit', viewport, { width: 1920, height: 1280 }), 2);
});

test('Cover fills both dimensions and leaves excess for central cropping.', () => {
  assert.equal(previewScale('cover', viewport, available), 1.25);
  assert.equal(previewScale('cover', viewport, { width: 480, height: 640 }), 1);
});

test('Width, height, and percentage modes follow their selected dimension or fixed scale.', () => {
  assert.equal(previewScale('width', viewport, available), 1.25);
  assert.equal(previewScale('height', viewport, available), .9375);
  assert.equal(previewScale('75', viewport, available), .75);
  assert.equal(previewScale('25', viewport, { width: 500, height: 800 }), .25);
});
