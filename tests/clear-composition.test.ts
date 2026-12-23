import { initialHistory } from './responsiveFixture.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { historyReducer, type HistoryAction } from '../src/contexts/GradientsContext/reducer.ts';
import { breakpointRegions, resolveGradientsAtSize } from '../src/utils/breakpoint.ts';
import { responsiveStylesheet } from '../src/utils/gradient.ts';
import { GradientType } from '../src/types/gradient.ts';

const edited = () => {
  let history = initialHistory;
  const actions: HistoryAction[] = [
    { type:'change',id:1,changes:{ visible:false } },
    { type:'add-breakpoint',id:'tall',definition:{ name:'Tall',minWidth:0,minHeight:800 } },
    { type:'add',gradient:{ id:40,name:'Tall layer',visible:true,type:GradientType.LINEAR,angle:'45deg',stopColors:[{ id:41,color:'#000000',size:['0%','0%'] },{ id:42,color:'#ffffff',size:['100%','100%'] }] } },
    { type:'size-composition',changes:{ mode:'cover',width:1200,height:800 } },
    { type:'select-breakpoint',id:'wide' },
    { type:'change-stop',id:1,stopId:2,changes:{ color:'#ff0000',midpoint:25 } },
    { type:'resize-height',height:1000 },
  ];
  for(const action of actions) history = historyReducer(history,action);
  return history;
};

test('Clearing removes all responsive layers while preserving breakpoints, sizing and viewport dimensions.', () => {
  const before = edited().present;
  const history = historyReducer({ past:[],present:before,future:[] },{ type:'clear-composition' });
  const after = history.present;
  assert.equal(after.selectedId,null);
  assert.equal(after.previewWidth,before.previewWidth); assert.equal(after.previewHeight,before.previewHeight);
  for(const [index,point] of after.breakpoints.entries()) {
    const { overrides: previousOverrides,...previousDefinition } = before.breakpoints[index];
    const { overrides,...definition } = point;
    assert.deepEqual(definition,previousDefinition);
    assert.ok(Object.keys(previousOverrides.layers).length || point.id === 'medium');
    assert.deepEqual(overrides,{ layers:{} });
  }
  for(const region of breakpointRegions(after.breakpoints)) assert.deepEqual(resolveGradientsAtSize(after.breakpoints,region.minWidth,region.minHeight),[]);
  const css = responsiveStylesheet(after.breakpoints);
  assert.match(css,/background-image: none/); assert.doesNotMatch(css,/(?:linear|radial)-gradient\(/);
});

test('One undo restores the complete cleared composition and redo clears it again with an obsolete redo branch removed.', () => {
  let history = edited();
  history = historyReducer(history,{ type:'change',id:5,changes:{ angle:'30deg' } });
  history = historyReducer(history,{ type:'undo' });
  assert.equal(history.future.length,1);
  const before = history.present, previousLength = history.past.length;
  const cleared = historyReducer(history,{ type:'clear-composition' });
  assert.equal(cleared.past.length,previousLength+1); assert.equal(cleared.future.length,0);
  const restored = historyReducer(cleared,{ type:'undo' });
  assert.deepEqual(restored.present,before);
  const redone = historyReducer(restored,{ type:'redo' });
  assert.deepEqual(redone.present,cleared.present);
});

test('New layers after clearing start from empty responsive views and repeated clearing creates no undo step.', () => {
  const cleared = historyReducer(edited(),{ type:'clear-composition' });
  assert.equal(historyReducer(cleared,{ type:'clear-composition' }),cleared);
  const added = historyReducer(cleared,{ type:'add',gradient:{ id:50,name:'Fresh layer',visible:true,type:GradientType.LINEAR,angle:'90deg',stopColors:[{ id:51,color:'#123456',size:['0%','0%'] },{ id:52,color:'#abcdef',size:['100%','100%'] }] } });
  assert.deepEqual(resolveGradientsAtSize(added.present.breakpoints,1440,1000).map(layer=>layer.id),[50]);
  assert.deepEqual(resolveGradientsAtSize(added.present.breakpoints,390,640),[]);
  assert.deepEqual(resolveGradientsAtSize(added.present.breakpoints,390,900),[]);
  assert.equal(added.present.selectedId,50);
});
