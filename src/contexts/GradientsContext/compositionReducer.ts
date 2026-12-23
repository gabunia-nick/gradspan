import { arrayMove } from '@dnd-kit/sortable';
import { GradientType, RadialGradientShape, type GradientChanges, type GradientLayer, type GradientStopColor } from '../../types/gradient.ts';

export type CompositionState = { gradients: GradientLayer[]; selectedId: number | null };
export type CompositionAction =
  | { type: 'select'; id: number }
  | { type: 'add'; gradient: GradientLayer }
  | { type: 'remove'; id: number }
  | { type: 'change'; id: number; changes: GradientChanges }
  | { type: 'convert'; id: number; gradientType: GradientType }
  | { type: 'add-stop'; id: number; stop: GradientStopColor & { id: number } }
  | { type: 'remove-stop'; id: number; stopId: number }
  | { type: 'change-stop'; id: number; stopId: number; changes: Partial<GradientStopColor> }
  | { type: 'sort'; activeId: number; overId: number }
  | { type: 'sort-stops'; id: number; activeId: number; overId: number };

const reorder = <T extends { id: number }>(items: T[], activeId: number, overId: number) => {
  const from = items.findIndex(item => item.id === activeId);
  const to = items.findIndex(item => item.id === overId);
  return from < 0 || to < 0 || from === to ? items : arrayMove(items, from, to);
};

const editGradient = (gradient: GradientLayer, action: CompositionAction): GradientLayer => {
  if (!('id' in action) || gradient.id !== action.id) return gradient;
  switch (action.type) {
    case 'change':
      if (Object.entries(action.changes).every(([key, value]) => gradient[key as keyof GradientLayer] === value)) return gradient;
      return { ...gradient, ...action.changes };
    case 'convert':
      if (gradient.type === action.gradientType) return gradient;
      return action.gradientType === GradientType.LINEAR
        ? { ...gradient, type: GradientType.LINEAR, angle: '135deg' }
        : { ...gradient, type: GradientType.RADIAL, shape: RadialGradientShape.ELLIPSE, size: '', position: '50% 50%' };
    case 'add-stop':
      return { ...gradient, stopColors: [...gradient.stopColors, action.stop] };
    case 'remove-stop':
      return gradient.stopColors.length <= 2 ? gradient : {
        ...gradient, stopColors: gradient.stopColors.filter(stop => stop.id !== action.stopId),
      };
    case 'change-stop':
      if (!gradient.stopColors.some(stop => stop.id === action.stopId && Object.entries(action.changes).some(([key, value]) => stop[key as keyof GradientStopColor] !== value))) return gradient;
      return {
        ...gradient,
        stopColors: gradient.stopColors.map(stop => stop.id === action.stopId ? { ...stop, ...action.changes } : stop),
      };
    case 'sort-stops': {
      const stopColors = reorder(gradient.stopColors, action.activeId, action.overId);
      return stopColors === gradient.stopColors ? gradient : { ...gradient, stopColors };
    }
    default:
      return gradient;
  }
};

export const compositionReducer = (state: CompositionState, action: CompositionAction): CompositionState => {
  switch (action.type) {
    case 'select':
      return state.selectedId === action.id ? state : { ...state, selectedId: action.id };
    case 'add':
      return { gradients: [action.gradient, ...state.gradients], selectedId: action.gradient.id };
    case 'remove': {
      const gradients = state.gradients.filter(gradient => gradient.id !== action.id);
      return { gradients, selectedId: state.selectedId === action.id ? gradients[0]?.id ?? null : state.selectedId };
    }
    case 'sort': {
      const gradients = reorder(state.gradients, action.activeId, action.overId);
      return gradients === state.gradients ? state : { ...state, gradients };
    }
    default: {
      const gradients = state.gradients.map(gradient => editGradient(gradient, action));
      return gradients.every((gradient, index) => gradient === state.gradients[index]) ? state : { ...state, gradients };
    }
  }
};

