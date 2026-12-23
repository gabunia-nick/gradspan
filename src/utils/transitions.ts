import type { GradientStopColor } from '../types/gradient.ts';

const unit = (value: string) => value.match(/[a-z%]+$/)?.[0];
const maximum = (a: string, b: string) => a === b ? a : unit(a) && unit(a) === unit(b)
  ? `${Math.max(parseFloat(a), parseFloat(b))}${unit(a)}` : `max(${a}, ${b})`;
export const betweenPositions = (a: string, b: string, ratio: number) => {
  if (a === b) return a;
  if (unit(a) && unit(a) === unit(b)) return `${Number((parseFloat(a) + (parseFloat(b) - parseFloat(a)) * ratio).toFixed(6))}${unit(a)}`;
  return `calc((${a}) * ${Number((1 - ratio).toFixed(6))} + (${b}) * ${Number(ratio.toFixed(6))})`;
};

// Resolve CSS stop fixup before inserting hints, including implicit stops and solid bands.
export const stopBoundaries = (stops: GradientStopColor[]) => {
  const entries = stops.flatMap((stop, index) => {
    const positions = stop.size.filter(Boolean);
    return (positions.length ? positions : ['']).map(value => ({ index, value }));
  });
  if (!entries.length) return [];
  if (!entries[0].value) entries[0].value = '0%';
  if (!entries[entries.length - 1].value) entries[entries.length - 1].value = '100%';
  let previous = entries[0].value;
  for (const entry of entries) if (entry.value) { entry.value = maximum(previous, entry.value); previous = entry.value; }
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].value) continue;
    let next = i;
    while (!entries[next].value) next++;
    for (let j = i; j < next; j++) entries[j].value = betweenPositions(entries[i - 1].value, entries[next].value, (j - i + 1) / (next - i + 1));
    i = next;
  }
  return stops.map((_, index) => {
    const positions = entries.filter(entry => entry.index === index);
    return { from: positions[0].value, to: positions[positions.length - 1].value };
  });
};

export const transitionHint = (stops: GradientStopColor[], index: number) => {
  const midpoint = stops[index]?.midpoint ?? 50;
  if (midpoint === 50 || index >= stops.length - 1) return '';
  const bounds = stopBoundaries(stops);
  const from = bounds[index].to, to = bounds[index + 1].from;
  return from === to ? '' : betweenPositions(from, to, Math.max(1, Math.min(99, midpoint)) / 100);
};
