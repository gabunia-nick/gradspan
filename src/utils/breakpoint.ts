import { GradientType, RadialGradientShape, type GradientLayer } from '../types/gradient.ts';
import type { Breakpoint, BreakpointDefinition, ColorStop, CompositionOverrides, LayerFields, LayerOverride, StopOverride } from '../types/breakpoint.ts';

export const MAX_PREVIEW_WIDTH = 10000;
export const PREVIEW_HEIGHT = 640;
export const MAX_PREVIEW_HEIGHT = 10000;
export const isDesktopFirst = (points: Breakpoint[]) => !!points.find(point => point.id === 'base')?.desktopFirst;

// Base and unrestricted axes precede every constrained rule in either direction.
const rank = (limit: number, desktop: boolean) => desktop && limit ? Math.max(MAX_PREVIEW_WIDTH, MAX_PREVIEW_HEIGHT) + 1 - limit : limit;
export const sortedBreakpoints = (points: Breakpoint[]) => {
  const desktop = isDesktopFirst(points);
  return [...points].sort((a,b) => rank(a.minWidth,desktop) - rank(b.minWidth,desktop)
    || rank(a.minHeight ?? 0,desktop) - rank(b.minHeight ?? 0,desktop));
};

export const matchesRule = (point: Pick<Breakpoint, 'minWidth' | 'minHeight'>, width: number, height: number, desktop: boolean) =>
  desktop ? (!point.minWidth || width < point.minWidth) && (!point.minHeight || height < point.minHeight)
    : width >= point.minWidth && height >= (point.minHeight ?? 0);

export const matchingBreakpoints = (points: Breakpoint[], width: number, height: number) => {
  const desktop = isDesktopFirst(points);
  return sortedBreakpoints(points).filter(point => matchesRule(point,width,height,desktop));
};

export const ruleSample = (points: Breakpoint[], id: string) => {
  const point = points.find(item => item.id === id);
  const width = point?.minWidth ?? 0, height = point?.minHeight ?? 0;
  return isDesktopFirst(points)
    ? { width: width ? width - 1 : MAX_PREVIEW_WIDTH, height: height ? height - 1 : MAX_PREVIEW_HEIGHT }
    : { width, height };
};
export const breakpointAtSize = (breakpoints: Breakpoint[], width: number, height: number) => matchingBreakpoints(breakpoints,width,height).pop() ?? sortedBreakpoints(breakpoints)[0];
export const breakpointAtWidth = (breakpoints: Breakpoint[], width: number) => breakpointAtSize(breakpoints,width,PREVIEW_HEIGHT);

export const breakpointRegions = (breakpoints: Breakpoint[]) => {
  const widths = [...new Set([0,...breakpoints.map(point => point.minWidth)])].sort((a,b) => a-b);
  const heights = [...new Set([0,...breakpoints.map(point => point.minHeight ?? 0)])].sort((a,b) => a-b);
  return widths.flatMap((width,x) => heights.map((height,y) => ({ minWidth:width,minHeight:height,maxWidth:(widths[x+1] ?? MAX_PREVIEW_WIDTH+1)-1,maxHeight:(heights[y+1] ?? MAX_PREVIEW_HEIGHT+1)-1 })));
};
// Use physical viewport samples for resolution and directional thresholds for CSS.
export const cascadeRegions = (points: Breakpoint[], desktop = isDesktopFirst(points)) => {
  const regions = breakpointRegions(points);
  return (desktop ? regions.reverse() : regions).map(region => ({
    width: region.minWidth, height: region.minHeight,
    minWidth: desktop ? (region.maxWidth === MAX_PREVIEW_WIDTH ? 0 : region.maxWidth + 1) : region.minWidth,
    minHeight: desktop ? (region.maxHeight === MAX_PREVIEW_HEIGHT ? 0 : region.maxHeight + 1) : region.minHeight,
  }));
};

export const mediaQueryFor = (region: { minWidth: number; minHeight?: number }, desktop = false) => desktop
  ? [region.minWidth ? `(width < ${region.minWidth}px)` : '', region.minHeight ? `(height < ${region.minHeight}px)` : ''].filter(Boolean).join(' and ')
  : [region.minWidth ? `(min-width: ${region.minWidth}px)` : '',region.minHeight ? `(min-height: ${region.minHeight}px)` : ''].filter(Boolean).join(' and ');

export const validateBreakpoint = (breakpoints: Breakpoint[], definition: BreakpointDefinition, id?: string) => {
  const height = definition.minHeight ?? 0;
  if (!definition.name.trim()) return 'Enter a breakpoint name.';
  if (id === 'base') return definition.minWidth === 0 && height === 0 ? '' : 'Base starts at 0 × 0 px.';
  if (!Number.isInteger(definition.minWidth) || definition.minWidth < 0 || definition.minWidth > MAX_PREVIEW_WIDTH) return `Use a whole width from 0 to ${MAX_PREVIEW_WIDTH} px.`;
  if (!Number.isInteger(height) || height < 0 || height > MAX_PREVIEW_HEIGHT) return `Use a whole height from 0 to ${MAX_PREVIEW_HEIGHT} px.`;
  if (!definition.minWidth && !height) return 'Set a width or height threshold above zero.';
  if (breakpoints.some(point => point.id !== id && point.minWidth === definition.minWidth && (point.minHeight ?? 0) === height)) return 'A breakpoint already starts at this width and height.';
  return '';
};

export const previewSizeFor = (breakpoints: Breakpoint[], id: string) => {
  const point = breakpoints.find(item => item.id === id);
  if (!point) return { previewWidth:390,previewHeight:PREVIEW_HEIGHT };
  const candidates = breakpointRegions(breakpoints).filter(region => breakpointAtSize(breakpoints,region.minWidth,region.minHeight).id === id).map(region => {
    const previewWidth = Math.max(region.minWidth,Math.min(point.previewWidth,region.maxWidth));
    const previewHeight = Math.max(region.minHeight,Math.min(point.previewHeight ?? PREVIEW_HEIGHT,region.maxHeight));
    return { previewWidth,previewHeight,distance:Math.abs(previewWidth-point.previewWidth)+Math.abs(previewHeight-(point.previewHeight ?? PREVIEW_HEIGHT)) };
  }).sort((a,b) => a.distance-b.distance);
  return { previewWidth:candidates[0]?.previewWidth ?? point.minWidth,previewHeight:candidates[0]?.previewHeight ?? point.minHeight ?? 0 };
};
export const previewWidthFor = (breakpoints: Breakpoint[], id: string) => previewSizeFor(breakpoints,id).previewWidth;

const inOrder = <T extends { id: number }>(items: T[], order?: number[]) => {
  if (!order) return items;
  const positions = new Map(order.map((id, index) => [id, index]));
  return [...items].sort((a, b) => (positions.get(a.id) ?? order.length) - (positions.get(b.id) ?? order.length));
};

const applyStops = (source: ColorStop[], patch: LayerOverride) => {
  const stops = [...source];
  for (const override of Object.values(patch.stops ?? {})) {
    if (override.added && !stops.some(stop => stop.id === override.added?.id)) stops.push(override.added);
  }
  // Deleting or moving a breakpoint can remove stops that a later deletion depended on.
  let removable = stops.length - 2;
  const remaining = stops.filter(stop => {
    if (!patch.stops?.[stop.id]?.removed || removable <= 0) return true;
    removable--;
    return false;
  });
  const restoreOrder = remaining.some(stop => patch.stops?.[stop.id]?.removed);
  return inOrder(remaining.map(stop => {
    const changes = patch.stops?.[stop.id];
    return changes ? { ...stop, color: changes.color ?? stop.color, midpoint: changes.midpoint ?? stop.midpoint, size: [changes.from ?? stop.size[0], changes.to ?? stop.size[1]] as [string, string] } : stop;
  }), restoreOrder ? undefined : patch.stopOrder);
};

const positionOf = (layer: GradientLayer) => layer.type === GradientType.RADIAL ? (layer.position || '50% 50%').split(' ') : ['50%', '50%'];

const applyLayer = (source: GradientLayer, patch: LayerOverride): GradientLayer => {
  const fields = patch.fields ?? {};
  const common = { id: source.id, name: fields.name ?? source.name, visible: fields.visible ?? source.visible, repeating: fields.repeating ?? source.repeating, colorSpace: fields.colorSpace ?? source.colorSpace, hueMethod: fields.hueMethod ?? source.hueMethod, stopColors: applyStops(source.stopColors, patch) };
  const type = fields.type ?? source.type;
  if (type === GradientType.LINEAR) return { ...common, type, angle: fields.angle ?? (source.type === GradientType.LINEAR ? source.angle : '135deg') };
  const [x = '50%', y = '50%'] = positionOf(source);
  return {
    ...common, type,
    shape: fields.shape ?? (source.type === GradientType.RADIAL ? source.shape : RadialGradientShape.ELLIPSE),
    radius: fields.radius ?? (source.type === GradientType.RADIAL ? source.radius : undefined),
    radiusX: fields.radiusX ?? (source.type === GradientType.RADIAL ? source.radiusX : undefined),
    radiusY: fields.radiusY ?? (source.type === GradientType.RADIAL ? source.radiusY : undefined),
    size: fields.size ?? (source.type === GradientType.RADIAL ? source.size : ''),
    position: `${patch.position?.x ?? x} ${patch.position?.y ?? y}`,
  };
};

export const applyOverrides = (parent: GradientLayer[], overrides: CompositionOverrides) => {
  const layers = [...parent];
  for (const patch of Object.values(overrides.layers)) {
    if (patch.added && !layers.some(layer => layer.id === patch.added?.id)) layers.push(patch.added);
  }
  return inOrder(layers.filter(layer => !overrides.layers[layer.id]?.removed).map(layer => {
    const patch = overrides.layers[layer.id];
    return patch ? applyLayer(layer, patch) : layer;
  }), overrides.layerOrder);
};

export const resolveGradientsAtSize = (breakpoints: Breakpoint[], width: number, height: number) => matchingBreakpoints(breakpoints,width,height).reduce((layers,point) => applyOverrides(layers,point.overrides),[] as GradientLayer[]);
export const resolveGradients = (breakpoints: Breakpoint[], id: string) => {
  const { width, height } = ruleSample(breakpoints, id);
  return resolveGradientsAtSize(breakpoints, width, height);
};

export const protectedStops = (breakpoints: Breakpoint[], active: Breakpoint, layerId: number) => {
  const protectedIds = new Set<number>();
  for (const region of breakpointRegions(breakpoints)) {
    if (!matchesRule(active, region.minWidth, region.minHeight, isDesktopFirst(breakpoints))) continue;
    const layer = resolveGradientsAtSize(breakpoints,region.minWidth,region.minHeight).find(item => item.id === layerId);
    if (layer && layer.stopColors.length <= 2) layer.stopColors.forEach(stop => protectedIds.add(stop.id));
  }
  return protectedIds;
};

const fieldsOf = (layer: GradientLayer): LayerFields => ({
  name: layer.name, visible: layer.visible, type: layer.type,
  repeating: layer.repeating ?? false, colorSpace: layer.colorSpace ?? 'default', hueMethod: layer.hueMethod ?? 'shorter',
  ...(layer.type === GradientType.LINEAR ? { angle: layer.angle } : { shape: layer.shape, size: layer.size, radius: layer.radius ?? '200px', radiusX: layer.radiusX ?? '50%', radiusY: layer.radiusY ?? '50%' }),
});

const sameOrder = (before: { id: number }[], after: { id: number }[]) => before.length === after.length && before.every((item, index) => item.id === after[index].id);

// Record only fields changed by this edit, preserving all existing overrides.
export const recordOverrides = (original: CompositionOverrides, before: GradientLayer[], after: GradientLayer[]): CompositionOverrides => {
  const layers = { ...original.layers };
  for (const previous of before) if (!after.some(layer => layer.id === previous.id)) layers[previous.id] = { ...layers[previous.id], removed: true };
  for (const layer of after) {
    const previous = before.find(item => item.id === layer.id);
    if (!previous) { layers[layer.id] = { ...layers[layer.id], added: layer, removed: false }; continue; }
    if (layer === previous) continue;
    const patch: LayerOverride = { ...layers[layer.id] };
    const beforeFields = fieldsOf(previous);
    const afterFields = fieldsOf(layer);
    const changedFields = Object.fromEntries(Object.entries(afterFields).filter(([key, value]) => beforeFields[key as keyof LayerFields] !== value));
    if (Object.keys(changedFields).length) patch.fields = { ...patch.fields, ...changedFields };
    if (layer.type === GradientType.RADIAL) {
      const [x, y] = positionOf(layer), [oldX, oldY] = positionOf(previous);
      if (x !== oldX || y !== oldY) patch.position = { ...patch.position, ...(x !== oldX ? { x } : {}), ...(y !== oldY ? { y } : {}) };
    }
    const stops = { ...patch.stops };
    for (const old of previous.stopColors) if (!layer.stopColors.some(stop => stop.id === old.id)) stops[old.id] = { ...stops[old.id], removed: true };
    for (const stop of layer.stopColors) {
      const old = previous.stopColors.find(item => item.id === stop.id);
      if (!old) { stops[stop.id] = { added: stop }; continue; }
      const changes: StopOverride = {};
      if (stop.midpoint !== old.midpoint) changes.midpoint = stop.midpoint ?? 50;
      if (stop.color !== old.color) changes.color = stop.color;
      if (stop.size[0] !== old.size[0]) changes.from = stop.size[0];
      if (stop.size[1] !== old.size[1]) changes.to = stop.size[1];
      if (Object.keys(changes).length) stops[stop.id] = { ...stops[stop.id], ...changes };
    }
    if (Object.keys(stops).length) patch.stops = stops;
    if (!sameOrder(previous.stopColors, layer.stopColors)) patch.stopOrder = layer.stopColors.map(stop => stop.id);
    if (Object.keys(patch).length) layers[layer.id] = patch;
  }
  const result = { ...original, layers };
  if (!sameOrder(before, after)) result.layerOrder = after.map(layer => layer.id);
  return result;
};
