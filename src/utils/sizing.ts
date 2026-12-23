import type { Breakpoint } from '../types/breakpoint.ts';
import type { CompositionSizing } from '../types/sizing.ts';
import { matchingBreakpoints, ruleSample } from './breakpoint.ts';
import { previewScale, type PreviewSize } from './preview.ts';

export const defaultSizing: CompositionSizing = { mode: 'fill', width: 960, height: 640 };
export const resolveSizingAtSize = (breakpoints: Breakpoint[], width: number, height: number): CompositionSizing => matchingBreakpoints(breakpoints,width,height).reduce((result,point) => ({ ...result,...point.sizing }),defaultSizing);
export const resolveSizing = (breakpoints: Breakpoint[], id: string): CompositionSizing => {
  const { width, height } = ruleSample(breakpoints, id);
  return resolveSizingAtSize(breakpoints, width, height);
};
export const validSizing = (sizing: CompositionSizing) =>
  ['fill', 'fit', 'cover', 'width', 'height', 'original'].includes(sizing.mode)
  && [sizing.width, sizing.height].every(value => Number.isInteger(value) && value >= 1 && value <= 10000);

export const compositionLayout = (sizing: CompositionSizing, target: PreviewSize) => {
  const width = sizing.mode === 'fill' ? target.width : sizing.width;
  const height = sizing.mode === 'fill' ? target.height : sizing.height;
  const scale = sizing.mode === 'fill' || sizing.mode === 'original' ? 1 : previewScale(sizing.mode, sizing, target);
  return { width, height, scale, x: (target.width-width*scale)/2, y: (target.height-height*scale)/2 };
};

export const sizingToCss = (sizing: CompositionSizing) => {
  if (sizing.mode === 'fill') return '  width: 100%;\n  height: 100%;\n  transform: translate(-50%, -50%);';
  const x = `calc(100cqw / ${sizing.width}px)`, y = `calc(100cqh / ${sizing.height}px)`;
  const scale = sizing.mode === 'fit' ? `min(${x}, ${y})` : sizing.mode === 'cover' ? `max(${x}, ${y})`
    : sizing.mode === 'width' ? x : sizing.mode === 'height' ? y : '1';
  return `  width: ${sizing.width}px;\n  height: ${sizing.height}px;\n  transform: translate(-50%, -50%) scale(${scale});`;
};

// Sized compositions keep the authoring viewport and font as their reference.
export const designLengths = (value: string, sizing: CompositionSizing) => value.replace(/(-?\d+(?:\.\d+)?)(rem|em|vw|vh)\b/g, (_, amount: string, unit: string) => {
  const factor = unit === 'vw' ? sizing.width/100 : unit === 'vh' ? sizing.height/100 : 16;
  return `${Number((Number(amount)*factor).toFixed(6))}px`;
});
