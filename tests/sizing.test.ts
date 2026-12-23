import { initialHistory, initialState } from './responsiveFixture.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compositionLayout, designLengths, resolveSizing } from '../src/utils/sizing.ts';
import { responsiveStylesheet } from '../src/utils/gradient.ts';
import { editorReducer, historyReducer } from '../src/contexts/GradientsContext/reducer.ts';

const design = { mode: 'fit' as const, width: 960, height: 640 };

test('Composition modes size and center the same design inside the target.', () => {
  const target = { width: 600, height: 600 };
  assert.deepEqual(compositionLayout(design,target), { width:960,height:640,scale:.625,x:0,y:100 });
  assert.deepEqual(compositionLayout({ ...design,mode:'cover' },target), { width:960,height:640,scale:.9375,x:-150,y:0 });
  assert.equal(compositionLayout({ ...design,mode:'width' },target).scale,.625);
  assert.equal(compositionLayout({ ...design,mode:'height' },target).scale,.9375);
  assert.deepEqual(compositionLayout({ ...design,mode:'original' },target), { width:960,height:640,scale:1,x:-180,y:-20 });
  assert.deepEqual(compositionLayout({ ...design,mode:'fill' },target), { width:600,height:600,scale:1,x:0,y:0 });
});

test('Sizing fields inherit independently and invalid dimensions cannot change the composition.', () => {
  let history = historyReducer(initialHistory,{ type:'size-composition',changes:{ mode:'cover',width:960 } });
  history = historyReducer(history,{ type:'select-breakpoint',id:'base' });
  history = historyReducer(history,{ type:'size-composition',changes:{ height:800 } });
  assert.deepEqual(resolveSizing(history.present.breakpoints,'medium'),{ mode:'cover',width:960,height:800 });
  assert.equal(resolveSizing(history.present.breakpoints,'base').mode,'fill');
  const undone = historyReducer(history,{ type:'undo' });
  assert.equal(resolveSizing(undone.present.breakpoints,'medium').height,640);
  assert.equal(resolveSizing(historyReducer(undone,{ type:'redo' }).present.breakpoints,'medium').height,800);
  for(const value of [0,-1,1.5,10001,NaN]) assert.equal(editorReducer(initialState,{ type:'size-composition',changes:{ width:value } }),initialState);
});

test('Exported sizing uses a single composition surface and responsive scale rules.', () => {
  let state = editorReducer(initialState,{ type:'size-composition',changes:{ mode:'cover',width:960,height:640 } });
  state = editorReducer(state,{ type:'select-breakpoint',id:'wide' });
  state = editorReducer(state,{ type:'size-composition',changes:{ mode:'fit' } });
  const css = responsiveStylesheet(state.breakpoints);
  assert.match(css,/container-type: size/);
  assert.match(css,/\.gradspan-gradient::before/);
  assert.match(css,/width: 960px;\n\s+height: 640px;/);
  assert.match(css,/@media \(min-width: 640px\)/);
  assert.match(css,/max\(calc\(100cqw \/ 960px\), calc\(100cqh \/ 640px\)\)/);
  assert.match(css,/min\(calc\(100cqw \/ 960px\), calc\(100cqh \/ 640px\)\)/);
  assert.match(css,/translate\(-50%, -50%\)/);
  assert.match(css,/radial-gradient[\s\S]*linear-gradient/);
});

test('Sized compositions resolve viewport and font lengths against the authored design.', () => {
  assert.equal(designLengths('at 10vw 20vh, #aabbcc 2em 3rem, #ffffff 50%',design),'at 96px 128px, #aabbcc 32px 48px, #ffffff 50%');
  const changed = { ...design,width:800,height:600 };
  assert.equal(designLengths('10vw 20vh',changed),'80px 120px');
});
