import { initialHistory } from './responsiveFixture.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradientToCss, colorStopsToCss } from '../src/utils/gradient.ts';
import { radialRadii, resizeRadial } from '../src/utils/radial.ts';
import { historyReducer } from '../src/contexts/GradientsContext/reducer.ts';
import { resolveGradients } from '../src/utils/breakpoint.ts';
import { GradientType, RadialGradientShape, type RadialGradient } from '../src/types/gradient.ts';
const stops = [{ id: 1, color: '#000000' as const, size: ['0%', '20%'] as [string,string], midpoint: 25 }, { id: 2, color: '#ffffff' as const, size: ['100%', '100%'] as [string,string] }];
const radial: RadialGradient = { type: GradientType.RADIAL, shape: RadialGradientShape.ELLIPSE, size: '', position: '50% 50%', stopColors: stops };
const view = { width: 800, height: 600, fontSize: 16, rootFontSize: 16 };

test('Repeating gradients export interpolation and include hue direction only in polar spaces.', () => {
  assert.equal(gradientToCss({ type: GradientType.LINEAR, angle: '90deg', stopColors: stops, repeating: true, colorSpace: 'oklch', hueMethod: 'longer' }), 'repeating-linear-gradient(90deg in oklch longer hue, #000000 0% 20%, 40%, #ffffff 100% 100%)');
  assert.match(gradientToCss({ ...radial, repeating: true, colorSpace: 'oklab', hueMethod: 'longer' }), /^repeating-radial-gradient\(ellipse at 50% 50% in oklab,/);
  assert.doesNotMatch(gradientToCss({ ...radial, colorSpace: 'default', hueMethod: 'longer' }), / hue| in /);
});

test('Custom circle and ellipse sizes serialize independent radii and presets keep their geometry.', () => {
  assert.match(gradientToCss({ ...radial, size: 'custom', radiusX: '60%', radiusY: '100px' }), /ellipse 60% 100px at/);
  assert.match(gradientToCss({ ...radial, shape: RadialGradientShape.CIRCLE, size: 'custom', radius: '120px', radiusX: '60%' }), /circle 120px at/);
  assert.deepEqual(radialRadii({ ...radial, size: 'closest-side' }, view), [400,300]);
  assert.deepEqual(radialRadii({ ...radial, shape: RadialGradientShape.CIRCLE, size: 'farthest-corner' }, view), [500,500]);
  assert.deepEqual(resizeRadial({ ...radial, size: 'custom', radiusX: '50%', radiusY: '30%' }, 0, 80, view), { radiusX: '60%' });
  assert.deepEqual(resizeRadial({ ...radial, shape: RadialGradientShape.CIRCLE, size: 'custom', radius: '10px' }, 0, -40, view), { radius: '0px' });
  assert.deepEqual(resizeRadial({ ...radial, size: 'closest-side' }, 1, 20, view), { size: 'custom', radiusX: '400px', radiusY: '320px' });
});

test('Midpoints follow bands and implicit stops and disappear when a transition has no gap.', () => {
  assert.equal(colorStopsToCss(stops), '#000000 0% 20%, 40%, #ffffff 100% 100%');
  assert.equal(colorStopsToCss(stops.map(s => ({ ...s, size: ['', ''] }))), '#000000, 25%, #ffffff');
  assert.equal(colorStopsToCss([stops[0], { ...stops[1], size: ['10%', '10%'] }]), '#000000 0% 20%, #ffffff 10% 10%');
  assert.equal(colorStopsToCss([{ ...stops[0], size: ['0px', '20px'] }, stops[1]]), '#000000 0px 20px, calc((20px) * 0.75 + (max(20px, 100%)) * 0.25), #ffffff 100% 100%');
});

test('New fields and midpoints cascade independently and undo restores their responsive overrides.', () => {
  let history = historyReducer(initialHistory, { type: 'change', id: 1, changes: { size: 'custom', radiusX: '60%', colorSpace: 'oklch', hueMethod: 'longer', repeating: true } });
  history = historyReducer(history, { type: 'change-stop', id: 1, stopId: 2, changes: { midpoint: 25 } });
  history = historyReducer(history, { type: 'select-breakpoint', id: 'base' });
  history = historyReducer(history, { type: 'change', id: 1, changes: { radiusY: '70%', colorSpace: 'srgb', repeating: false } });
  history = historyReducer(history, { type: 'change-stop', id: 1, stopId: 2, changes: { color: '#ff0000' } });
  const layer = resolveGradients(history.present.breakpoints, 'medium')[0];
  assert.ok(layer.type === GradientType.RADIAL);
  assert.equal(layer.radiusX, '60%'); assert.equal(layer.radiusY, '70%');
  assert.equal(layer.colorSpace, 'oklch'); assert.equal(layer.repeating, true); assert.equal(layer.hueMethod, 'longer');
  assert.equal(layer.stopColors[0].midpoint,25); assert.equal(layer.stopColors[0].color,'#ff0000');
  const reverted = historyReducer(history, { type: 'undo' });
  assert.equal(resolveGradients(reverted.present.breakpoints, 'medium')[0].stopColors[0].color,'#d5ff78');
  assert.equal(resolveGradients(historyReducer(reverted, { type: 'redo' }).present.breakpoints, 'medium')[0].stopColors[0].color,'#ff0000');
});
