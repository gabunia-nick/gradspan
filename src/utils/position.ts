export type PositionViewport = { width: number; height: number; fontSize: number; rootFontSize: number };

const unitOf = (value: string) => value.match(/(?:%|px|em|rem|vw|vh)$/)?.[0] ?? '%';
const pixelsPerUnit = (unit: string, axis: 0 | 1, view: PositionViewport) => {
  switch (unit) {
    case '%': return (axis === 0 ? view.width : view.height) / 100;
    case 'em': return view.fontSize;
    case 'rem': return view.rootFontSize;
    case 'vw': return view.width / 100;
    case 'vh': return view.height / 100;
    default: return 1;
  }
};

export const positionPixels = (value: string, axis: 0 | 1, view: PositionViewport) =>
  parseFloat(value) * pixelsPerUnit(unitOf(value), axis, view);

export const movePosition = (position: string, dx: number, dy: number, view: PositionViewport) => {
  const [x = '50%', y = '50%'] = position.split(' ');
  return [x, y].map((value, index) => {
    const delta = index === 0 ? dx : dy;
    if (!delta) return value;
    const unit = unitOf(value);
    const factor = pixelsPerUnit(unit, index as 0 | 1, view);
    if (!factor) return value;
    return Number((parseFloat(value) + delta / factor).toFixed(4)) + unit;
  }).join(' ');
};
