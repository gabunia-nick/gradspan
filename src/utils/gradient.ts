import { GradientType, type Gradient, type GradientLayer, type GradientStopColor } from '../types/gradient.ts';
import { designLengths, resolveSizing, resolveSizingAtSize, sizingToCss } from './sizing.ts';
import { transitionHint } from './transitions.ts';
import type { Breakpoint } from '../types/breakpoint.ts';
import { resolveGradientsAtSize, sortedBreakpoints, cascadeRegions, isDesktopFirst, matchesRule, mediaQueryFor } from './breakpoint.ts';

export const colorStopsToCss = (stops: GradientStopColor[]) => stops.flatMap((stop, index) => {
  const color = [stop.color, ...stop.size.filter(Boolean)].join(' ');
  const hint = transitionHint(stops, index);
  return hint ? [color, hint] : [color];
}).join(', ');

export const isPolarSpace = (space?: string) => ['hsl', 'oklch', 'lch'].includes(space ?? '');
export const interpolationToCss = (gradient: Gradient) => !gradient.colorSpace || gradient.colorSpace === 'default' ? ''
  : ` in ${gradient.colorSpace}${isPolarSpace(gradient.colorSpace) ? ` ${gradient.hueMethod ?? 'shorter'} hue` : ''}`;

export const radialSizeToCss = (gradient: Extract<Gradient, { type: GradientType.RADIAL }>) => gradient.size === 'custom'
  ? gradient.shape === 'circle' ? gradient.radius ?? '200px' : `${gradient.radiusX ?? '50%'} ${gradient.radiusY ?? '50%'}`
  : gradient.size && gradient.size !== gradient.shape ? gradient.size : '';

export const gradientToCss = (gradient: Gradient) => {
  // Cascading structural edits can leave fewer than two effective stops.
  // A single color remains a solid gradient; an empty layer is transparent.
  const effectiveStops = gradient.stopColors.length > 1 ? gradient.stopColors : gradient.stopColors.length === 1
    ? [gradient.stopColors[0], gradient.stopColors[0]] : [{ color: '#00000000' as const, size: ['', ''] as [string, string] }, { color: '#00000000' as const, size: ['', ''] as [string, string] }];
  const stops = colorStopsToCss(effectiveStops);
  const prefix = gradient.repeating ? 'repeating-' : '';
  const interpolation = interpolationToCss(gradient);
  if (gradient.type === GradientType.LINEAR) return `${prefix}linear-gradient(${gradient.angle || '180deg'}${interpolation}, ${stops})`;
  const value = radialSizeToCss(gradient);
  const size = value ? ` ${value}` : '';
  const position = gradient.position ? ` at ${gradient.position}` : '';
  return `${prefix}radial-gradient(${gradient.shape}${size}${position}${interpolation}, ${stops})`;
};

export const gradientsToCss = (gradients: GradientLayer[]) =>
  gradients.filter(gradient => gradient.visible).map(gradientToCss).join(', ');


export const responsiveStylesheet = (breakpoints: Breakpoint[]) => {
  const sized = sortedBreakpoints(breakpoints).some(point => resolveSizing(breakpoints,point.id).mode !== 'fill');
  // Center with transforms only. A 50% layout offset can snap half a pixel
  // before the reverse translation, exposing a seam on odd-sized previews.
  const blocks: string[] = sized ? [`.gradspan-gradient {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  container-type: size;
}

.gradspan-gradient::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  translate: 50cqw 50cqh;
  z-index: -1;
  pointer-events: none;
  font-size: 16px;
  background-repeat: no-repeat;
}`] : [];
  const emitted: { minWidth:number; minHeight:number; rules:string }[] = [];
  // Resolve intersections explicitly: independent width/height rules can both apply.
  const desktop = isDesktopFirst(breakpoints);
  for (const region of cascadeRegions(breakpoints)) {
    const sizing = resolveSizingAtSize(breakpoints,region.width,region.height);
    const raw = gradientsToCss(resolveGradientsAtSize(breakpoints,region.width,region.height)) || 'none';
    const background = sized && sizing.mode !== 'fill' ? designLengths(raw,sizing) : raw;
    const rules = sized ? `.gradspan-gradient {
  aspect-ratio: ${sizing.width} / ${sizing.height};
}

.gradspan-gradient::before {
  background-image: ${background};
${sizingToCss(sizing)}
}` : `.gradspan-gradient {\n  background-image: ${background};\n}`;
    const previous = [...emitted].reverse().find(item => matchesRule(item, region.width, region.height, desktop));
    if (previous?.rules === rules) continue;
    const query = mediaQueryFor(region, desktop);
    blocks.push(query ? `@media ${query} {\n${rules.split('\n').map(line => '  '+line).join('\n')}\n}` : rules);
    emitted.push({ ...region,rules });
  }
  return blocks.join('\n\n');
};

export const previewStyles = (stylesheet: string, checkerboard: boolean) => `
html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; }
body { background: ${checkerboard ? 'repeating-conic-gradient(#e0e5dc 0% 25%, white 0% 50%) 50% / 20px 20px' : '#fff'}; }
.gradspan-gradient { width: 100%; height: 100%; }
${stylesheet}`;

export const previewDocument = (stylesheet: string, checkerboard: boolean) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
${previewStyles(stylesheet, checkerboard).replace(/<\/style/gi, '<\\/style')}
</style></head><body><div class="gradspan-gradient" role="img" aria-label="Gradient composition"></div></body></html>`;

export const stopUnit = (position: string) => position.match(/(?:%|px|em|rem|vw|vh)$/)?.[0] ?? '%';

export const moveStop = ([from, to]: GradientStopColor['size'], value: number): GradientStopColor['size'] => {
  const unit = stopUnit(from);
  const start = value + unit;
  if (!from || !to || stopUnit(to) !== unit) return [start, to];
  const end = value + (parseFloat(to) - parseFloat(from));
  return [start, Number(end.toFixed(6)) + unit];
};
