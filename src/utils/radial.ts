import { RadialGradientShape, type GradientChanges, type RadialGradient } from '../types/gradient.ts';
import { positionPixels, movePosition, type PositionViewport } from './position.ts';

export const radialRadii = (gradient: RadialGradient, view: PositionViewport) => {
  const circle = gradient.shape === RadialGradientShape.CIRCLE;
  if (gradient.size === 'custom') {
    if (circle) { const radius = positionPixels(gradient.radius ?? '200px', 0, view); return [radius, radius]; }
    return [positionPixels(gradient.radiusX ?? '50%', 0, view), positionPixels(gradient.radiusY ?? '50%', 1, view)];
  }
  const [x, y] = (gradient.position || '50% 50%').split(' ').map((value, index) => positionPixels(value, index as 0 | 1, view));
  const closest = gradient.size.startsWith('closest');
  const extent = closest ? Math.min : Math.max;
  const sideX = extent(Math.abs(x), Math.abs(view.width - x));
  const sideY = extent(Math.abs(y), Math.abs(view.height - y));
  const corners = [[x, y], [view.width - x, y], [x, view.height - y], [view.width - x, view.height - y]];
  const corner = corners.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[closest ? 0 : 3];
  if (circle) {
    const radius = gradient.size.endsWith('side') ? extent(sideX, sideY) : Math.hypot(...corner);
    return [radius, radius];
  }
  if (gradient.size.endsWith('side')) return [sideX, sideY];
  const factor = sideX && sideY ? Math.hypot(corner[0] / sideX, corner[1] / sideY) : Math.SQRT2;
  return [sideX * factor, sideY * factor];
};

const changedRadius = (value: string, axis: 0 | 1, delta: number, view: PositionViewport) => {
  const result = movePosition(axis === 0 ? `${value} 0px` : `0px ${value}`, axis === 0 ? delta : 0, axis === 1 ? delta : 0, view).split(' ')[axis];
  return parseFloat(result) < 0 ? result.replace(/^-?[\d.]+/, '0') : result;
};

export const resizeRadial = (gradient: RadialGradient, axis: 0 | 1, delta: number, view: PositionViewport): GradientChanges => {
  if (gradient.size === 'custom') {
    if (gradient.shape === RadialGradientShape.CIRCLE) return { radius: changedRadius(gradient.radius ?? '200px', 0, delta, view) };
    return axis === 0 ? { radiusX: changedRadius(gradient.radiusX ?? '50%', 0, delta, view) } : { radiusY: changedRadius(gradient.radiusY ?? '50%', 1, delta, view) };
  }
  const radii = radialRadii(gradient, view);
  return gradient.shape === RadialGradientShape.CIRCLE ? { size: 'custom', radius: `${Number(Math.max(0, radii[0] + delta).toFixed(4))}px` }
    : { size: 'custom', radiusX: `${Number(Math.max(0, radii[0] + (axis === 0 ? delta : 0)).toFixed(4))}px`, radiusY: `${Number(Math.max(0, radii[1] + (axis === 1 ? delta : 0)).toFixed(4))}px` };
};
