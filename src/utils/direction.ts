import type { Breakpoint } from '../types/breakpoint.ts';
import { cascadeRegions, isDesktopFirst, recordOverrides, resolveGradientsAtSize } from './breakpoint.ts';
import { resolveSizingAtSize } from './sizing.ts';

// Visit each viewport cell after its new parents. A combined lower bound can
// require separate upper bounds on each axis, so retain any necessary extra rules.
export const switchDirection = (points: Breakpoint[], desktop: boolean) => {
  if (desktop === isDesktopFirst(points)) return points;
  const baseWidth = desktop ? 1440 : 390;
  if (points.length === 1) return [{ ...points[0], desktopFirst: desktop, previewWidth: baseWidth }];

  const ids = new Set(points.map(point => point.id));
  const result: Breakpoint[] = [];
  for (const { width, height, minWidth, minHeight } of cascadeRegions(points, desktop)) {
    const existing = points.find(point => point.minWidth === minWidth && (point.minHeight ?? 0) === minHeight);
    const base = !minWidth && !minHeight;
    const layers = resolveGradientsAtSize(points, width, height);
    const parent = resolveGradientsAtSize(result, width, height);
    const overrides = recordOverrides({ layers: {} }, parent, layers);
    const target = resolveSizingAtSize(points, width, height);
    const inherited = resolveSizingAtSize(result, width, height);
    const sizing = base ? target : Object.fromEntries(Object.entries(target).filter(
      ([key,value]) => inherited[key as keyof typeof inherited] !== value
    ));
    if (!existing && !Object.keys(overrides.layers).length && !overrides.layerOrder && !Object.keys(sizing).length) continue;

    const label = [minWidth && `W ${minWidth}`, minHeight && `H ${minHeight}`].filter(Boolean).join(' · ');
    let id = existing?.id ?? `region-${minWidth}-${minHeight}`;
    // A previously generated rule may have been moved to another threshold.
    while (!existing && ids.has(id)) id += '-';
    ids.add(id);
    result.push({
      id,
      name: existing?.name ?? label, minWidth, minHeight, overrides, sizing,
      previewWidth: base ? baseWidth : existing?.previewWidth ?? (minWidth || baseWidth),
      previewHeight: existing?.previewHeight ?? (minHeight || points[0].previewHeight),
      ...(base ? { desktopFirst: desktop } : {}),
    });
  }
  return result;
};
