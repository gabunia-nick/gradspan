import { mintSilk, mintSilkSize } from './mintSilk.ts';
import { switchDirection } from '../../utils/direction.ts';
import { compositionReducer, type CompositionAction, type CompositionState } from './compositionReducer.ts';
import type { CompositionSizing } from '../../types/sizing.ts';
import { resolveSizingAtSize, validSizing } from '../../utils/sizing.ts';
import type { Breakpoint, BreakpointDefinition } from '../../types/breakpoint.ts';
import { breakpointAtSize, MAX_PREVIEW_WIDTH, MAX_PREVIEW_HEIGHT, PREVIEW_HEIGHT, previewSizeFor, protectedStops, recordOverrides, resolveGradientsAtSize, sortedBreakpoints, validateBreakpoint } from '../../utils/breakpoint.ts';

export type EditorState = { breakpoints: Breakpoint[]; selectedId: number | null; previewWidth: number; previewHeight: number };
export type EditorAction = CompositionAction
  | { type: 'set-direction'; desktop: boolean }
  | { type: 'new-composition' }
  | { type: 'clear-composition' }
  | { type: 'size-composition'; changes: Partial<CompositionSizing> }
  | { type: 'resize-preview'; width: number }
  | { type: 'resize-height'; height: number }
  | { type: 'select-breakpoint'; id: string }
  | { type: 'add-breakpoint'; id: string; definition: BreakpointDefinition }
  | { type: 'update-breakpoint'; id: string; definition: BreakpointDefinition }
  | { type: 'remove-breakpoint'; id: string };

export const createEditorState = (
  { gradients, selectedId }: CompositionState,
  { width: previewWidth, height: previewHeight, mode }: CompositionSizing,
): EditorState => ({
  selectedId,
  previewWidth,
  previewHeight,
  breakpoints: [
    { id: 'base', name: 'Base', minWidth: 0, minHeight: 0, previewHeight, sizing: { mode, width: previewWidth, height: previewHeight }, previewWidth: 390, overrides: { layers: Object.fromEntries(gradients.map(gradient => [gradient.id, { added: gradient }])), layerOrder: gradients.map(gradient => gradient.id) } },
  ],
});

export const initialState = createEditorState(mintSilk, mintSilkSize);

const withSelection = (state: EditorState): EditorState => {
  if (state.selectedId === null) return state;
  const gradients = resolveGradientsAtSize(state.breakpoints,state.previewWidth,state.previewHeight);
  return gradients.some(layer => layer.id === state.selectedId) ? state : { ...state, selectedId: gradients[0]?.id ?? null };
};

export const editorReducer = (state: EditorState, action: EditorAction): EditorState => {
  switch (action.type) {
    case 'set-direction': {
      const breakpoints = switchDirection(state.breakpoints, action.desktop);
      return breakpoints === state.breakpoints ? state : withSelection({ ...state, breakpoints });
    }
    case 'new-composition':
      return createEditorState({ gradients: [], selectedId: null }, { width: 390, height: PREVIEW_HEIGHT, mode: 'fill' });
    case 'clear-composition': {
      if (state.selectedId === null && state.breakpoints.every(point => !Object.keys(point.overrides.layers).length && !point.overrides.layerOrder?.length)) return state;
      return { ...state,selectedId:null,breakpoints:state.breakpoints.map(point => ({ ...point,overrides:{ layers:{} } })) };
    }
    case 'size-composition': {
      const point = breakpointAtSize(state.breakpoints,state.previewWidth,state.previewHeight);
      const current = resolveSizingAtSize(state.breakpoints,state.previewWidth,state.previewHeight);
      if (!validSizing({ ...current, ...action.changes }) || Object.entries(action.changes).every(([key,value]) => current[key as keyof CompositionSizing] === value)) return state;
      return { ...state, breakpoints: state.breakpoints.map(item => item.id === point.id ? { ...item, sizing: { ...item.sizing, ...action.changes } } : item) };
    }
    case 'resize-preview': {
      if (!Number.isFinite(action.width)) return state;
      const previewWidth = Math.max(0, Math.min(MAX_PREVIEW_WIDTH, Math.round(action.width)));
      return previewWidth === state.previewWidth ? state : withSelection({ ...state, previewWidth });
    }
    case 'resize-height': {
      if (!Number.isFinite(action.height)) return state;
      const previewHeight = Math.max(0,Math.min(MAX_PREVIEW_HEIGHT,Math.round(action.height)));
      return previewHeight === state.previewHeight ? state : withSelection({ ...state,previewHeight });
    }
    case 'select-breakpoint':
      return state.breakpoints.some(point => point.id === action.id) ? withSelection({ ...state, ...previewSizeFor(state.breakpoints,action.id) }) : state;
    case 'add-breakpoint': {
      if (state.breakpoints.some(point => point.id === action.id) || validateBreakpoint(state.breakpoints, action.definition)) return state;
      const point: Breakpoint = { id: action.id, ...action.definition, name: action.definition.name.trim(), minHeight: action.definition.minHeight ?? 0, previewHeight: Math.max(action.definition.minHeight ?? 0,state.previewHeight), previewWidth: Math.max(action.definition.minWidth,state.previewWidth), overrides: { layers: {} } };
      return withSelection({ ...state, breakpoints: sortedBreakpoints([...state.breakpoints, point]), ...previewSizeFor([...state.breakpoints,point],point.id) });
    }
    case 'update-breakpoint': {
      const current = state.breakpoints.find(point => point.id === action.id);
      if (!current || validateBreakpoint(state.breakpoints, action.definition, action.id)) return state;
      if (current.name === action.definition.name.trim() && current.minWidth === action.definition.minWidth && (current.minHeight ?? 0) === (action.definition.minHeight ?? 0)) return state;
      const breakpoints = sortedBreakpoints(state.breakpoints.map(point => point.id === action.id ? { ...point, ...action.definition, name: action.definition.name.trim() } : point));
      return withSelection({ ...state, breakpoints, ...(current.minWidth === action.definition.minWidth && (current.minHeight ?? 0) === (action.definition.minHeight ?? 0) ? { previewWidth:state.previewWidth,previewHeight:state.previewHeight } : previewSizeFor(breakpoints,action.id)) });
    }
    case 'remove-breakpoint': {
      if (action.id === 'base' || !state.breakpoints.some(point => point.id === action.id)) return state;
      return withSelection({ ...state, breakpoints: state.breakpoints.filter(point => point.id !== action.id) });
    }
    default: {
      const active = breakpointAtSize(state.breakpoints,state.previewWidth,state.previewHeight);
      if (action.type === 'remove-stop' && protectedStops(state.breakpoints, active, action.id).has(action.stopId)) return state;
      const gradients = resolveGradientsAtSize(state.breakpoints,state.previewWidth,state.previewHeight);
      const current = { gradients, selectedId: state.selectedId };
      const next = compositionReducer(current, action);
      if (next === current) return state;
      if (action.type === 'select') return { ...state, selectedId: next.selectedId };
      const overrides = recordOverrides(active.overrides, gradients, next.gradients);
      return withSelection({ ...state, selectedId: next.selectedId, breakpoints: state.breakpoints.map(point => point.id === active.id ? { ...point, overrides } : point) });
    }
  }
};

type History = { editStart?: History; past: EditorState[]; present: EditorState; future: EditorState[] };
export type HistoryAction = { type: 'begin-edit' } | { type: 'end-edit' } | { type: 'cancel-edit' } | EditorAction | { type: 'undo' } | { type: 'redo' };
export const initialHistory: History = { past: [], present: initialState, future: [] };
export const historyReducer = (history: History, action: HistoryAction): History => {
  const { past, present: current, future } = history;
  if (action.type === 'begin-edit') return { past, present: current, future, editStart: { past, present: current, future } };
  if (action.type === 'cancel-edit') return history.editStart ?? history;
  if (action.type === 'end-edit') return history.editStart ? { past, present: current, future } : history;
  if (action.type === 'undo') {
    const previous = history.past[history.past.length - 1];
    return previous ? { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] } : history;
  }
  if (action.type === 'redo') {
    const next = history.future[0];
    return next ? { past: [...history.past, history.present], present: next, future: history.future.slice(1) } : history;
  }
  const present = editorReducer(history.present, action);
  if (present === history.present) return history;
  if (action.type === 'select' || action.type === 'resize-preview' || action.type === 'resize-height' || action.type === 'select-breakpoint') return { ...history, present };
  // Live updates share a single undo point until the gesture or field edit ends.
  const start = history.editStart ?? history;
  return { editStart: history.editStart, past: [...start.past.slice(-99), start.present], present, future: [] };
};
