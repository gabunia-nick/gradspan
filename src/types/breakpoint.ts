import type { CompositionSizing } from './sizing';
import type { GradientChanges, GradientLayer, GradientStopColor, GradientType } from './gradient';

export type ColorStop = GradientStopColor & { id: number };
export type StopOverride = {
  added?: ColorStop;
  removed?: boolean;
  color?: GradientStopColor['color'];
  midpoint?: number;
  from?: string;
  to?: string;
};

export type LayerFields = Omit<GradientChanges, 'position'> & { type?: GradientType };
export type LayerOverride = {
  added?: GradientLayer;
  removed?: boolean;
  fields?: LayerFields;
  position?: { x?: string; y?: string };
  stops?: Record<number, StopOverride>;
  stopOrder?: number[];
};

export type CompositionOverrides = { layers: Record<number, LayerOverride>; layerOrder?: number[] };
export type Breakpoint = {
  // Only Base carries the cascade direction. Zero thresholds always mean unrestricted.
  desktopFirst?: boolean;
  sizing?: Partial<CompositionSizing>;
  id: string;
  name: string;
  minWidth: number;
  minHeight?: number;
  previewWidth: number;
  previewHeight?: number;
  overrides: CompositionOverrides;
};

export type BreakpointDefinition = Pick<Breakpoint, 'name' | 'minWidth' | 'minHeight'>;
