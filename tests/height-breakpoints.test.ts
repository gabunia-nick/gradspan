import { initialHistory, initialState } from './responsiveFixture.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breakpointAtSize, previewSizeFor, resolveGradientsAtSize, validateBreakpoint } from '../src/utils/breakpoint.ts';
import { resolveSizingAtSize } from '../src/utils/sizing.ts';
import { responsiveStylesheet } from '../src/utils/gradient.ts';
import { editorReducer, historyReducer, type EditorState, type EditorAction } from '../src/contexts/GradientsContext/reducer.ts';
import { GradientType } from '../src/types/gradient.ts';

const edit = (state: EditorState,...actions: EditorAction[]) => actions.reduce(editorReducer,state);
const definition = { name:'Tall',minWidth:0,minHeight:800 };
const addTall = () => edit(initialState,{ type:'add-breakpoint',id:'tall',definition });
const resolved = (state: EditorState,width:number,height:number) => resolveGradientsAtSize(state.breakpoints,width,height);

const overlapping = () => edit(addTall(),
  { type:'change-stop',id:1,stopId:2,changes:{ color:'#ff0000' } },
  { type:'size-composition',changes:{ mode:'cover',width:960 } },
  { type:'select-breakpoint',id:'wide' },
  { type:'change',id:5,changes:{ angle:'90deg' } },
  { type:'size-composition',changes:{ height:800 } },
);

test('Height-only and combined rules apply at both exact minimum dimensions.', () => {
  const state = edit(addTall(),{ type:'add-breakpoint',id:'combined',definition:{ name:'Large tall',minWidth:800,minHeight:700 } });
  for(const [w,h,id] of [[639,799,'base'],[639,800,'tall'],[799,700,'medium'],[800,699,'medium'],[800,700,'combined']] as const) assert.equal(breakpointAtSize(state.breakpoints,w,h).id,id,`${w} × ${h}`);
  assert.equal(resolved(state,639,799)[0].stopColors[0].color,'#d5ff78');
});

test('Only matching rules contribute properties and sizing in overlapping width and height regions.', () => {
  const state = overlapping();
  const wideTall = resolved(state,1440,900), wideShort = resolved(state,1440,799);
  assert.equal(wideTall[0].stopColors[0].color,'#ff0000');
  assert.equal(wideShort[0].stopColors[0].color,'#d5ff78');
  const foundation = wideTall.find(layer => layer.id === 5)!;
  assert.ok(foundation.type === GradientType.LINEAR); assert.equal(foundation.angle,'90deg');
  assert.equal(resolveSizingAtSize(state.breakpoints,1440,900).mode,'cover');
  assert.equal(resolveSizingAtSize(state.breakpoints,1440,900).height,800);
  assert.equal(resolveSizingAtSize(state.breakpoints,1440,799).mode,'fill');
  assert.equal(resolveSizingAtSize(state.breakpoints,639,900).height,640);
});

test('Selecting each tab chooses a size where that rule wins and height resizing does not add history.', () => {
  const state = edit(addTall(),{ type:'add-breakpoint',id:'combined',definition:{ name:'Large tall',minWidth:640,minHeight:900 } });
  for(const point of state.breakpoints) {
    const size = previewSizeFor(state.breakpoints,point.id);
    assert.equal(breakpointAtSize(state.breakpoints,size.previewWidth,size.previewHeight).id,point.id);
    const selected = editorReducer(state,{ type:'select-breakpoint',id:point.id });
    assert.deepEqual({ previewWidth:selected.previewWidth,previewHeight:selected.previewHeight },size);
  }
  const history = historyReducer(initialHistory,{ type:'resize-height',height:850 });
  assert.equal(history.present.previewHeight,850); assert.equal(history.past.length,0);
  assert.equal(historyReducer(history,{ type:'resize-height',height:NaN }),history);
});

test('Breakpoint pairs are unique while equal widths with different heights are allowed and undo restores both thresholds.', () => {
  assert.equal(validateBreakpoint(initialState.breakpoints,{ name:'Medium tall',minWidth:640,minHeight:800 }),'');
  assert.ok(validateBreakpoint(initialState.breakpoints,{ name:'Duplicate',minWidth:640,minHeight:0 }));
  assert.ok(validateBreakpoint(initialState.breakpoints,{ name:'Other base',minWidth:0,minHeight:0 }));
  assert.ok(validateBreakpoint(initialState.breakpoints,{ name:'Base',minWidth:0,minHeight:1 },'base'));
  for(const minHeight of [-1,1.5,10001,NaN]) assert.ok(validateBreakpoint(initialState.breakpoints,{ ...definition,minHeight }));
  let history = historyReducer(initialHistory,{ type:'add-breakpoint',id:'tall',definition });
  history = historyReducer(history,{ type:'update-breakpoint',id:'tall',definition:{ ...definition,minWidth:640,minHeight:900 } });
  history = historyReducer(history,{ type:'remove-breakpoint',id:'tall' });
  const restored = historyReducer(history,{ type:'undo' });
  assert.equal(restored.present.breakpoints.find(point => point.id === 'tall')!.minHeight,900);
  const original = historyReducer(restored,{ type:'undo' });
  assert.equal(original.present.breakpoints.find(point => point.id === 'tall')!.minWidth,0);
  assert.equal(original.present.breakpoints.find(point => point.id === 'tall')!.minHeight,800);
});

test('Stop removals respect the two-stop minimum across height and width intersections.', () => {
  let state = edit(addTall(),{ type:'remove-stop',id:1,stopId:2 },{ type:'select-breakpoint',id:'wide' });
  const blocked = editorReducer(state,{ type:'remove-stop',id:1,stopId:3 });
  assert.equal(blocked,state);
  state = editorReducer(state,{ type:'remove-stop',id:1,stopId:2 });
  assert.deepEqual(resolved(state,1440,900)[0].stopColors.map(stop => stop.id),[3,4]);
});

test('Export includes height queries and intersection rules that retain all matching overrides.', () => {
  const state = overlapping();
  const css = responsiveStylesheet(state.breakpoints);
  assert.match(css,/@media \(min-height: 800px\)/);
  const intersection = css.slice(css.indexOf('@media (min-width: 1024px) and (min-height: 800px)'));
  assert.match(intersection,/#ff0000/); assert.match(intersection,/linear-gradient\(90deg/);
  assert.match(intersection,/max\(calc\(100cqw \/ 960px\), calc\(100cqh \/ 800px\)\)/);
  assert.match(css,/@media \(min-width: 1024px\) \{/);
});
