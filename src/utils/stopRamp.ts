import type { GradientStopColor } from '../types/gradient.ts';
import { moveStop, stopUnit } from './gradient.ts';
import { stopBoundaries } from './transitions.ts';

export type RampUnits = Record<string, number>;
type Range = { min: number; max: number };
const rounded = (value: number) => Number(value.toFixed(6));

// The ramp represents a 0–100% gradient line, extended to include outlying stops.
// Convert other lengths to the same scale before resolving omitted CSS positions.
export const stopRamp = (stops: GradientStopColor[], units: RampUnits, fixedRange?: Range) => {
  const percent = (text: string) => text ? parseFloat(text) * 100 / units[stopUnit(text)] : null;
  const positions = stops.map(({ size }) => size.map(percent));
  const explicit = positions.flat().filter((value): value is number => value !== null);
  const range = fixedRange ?? { min: Math.min(0, ...explicit), max: Math.max(100, ...explicit) };
  const project = (value: number) => (value - range.min) * 100 / (range.max - range.min);
  const cssStops = stops.map((stop, index): GradientStopColor => {
    const [from, to] = positions[index];
    const format = (value: number | null) => value === null ? '' : rounded(value) + '%';
    return { ...stop, size: [format(from), format(to)] };
  });
  const bounds = stopBoundaries(cssStops);
  const handles = stops.map(({ size }, index) => {
    const text = size[0] || size[1];
    const unit = stopUnit(text);
    const [from, to] = positions[index];
    const position = from ?? to ?? parseFloat(bounds[index].from);
    const value = text ? parseFloat(text) : position;
    return {
      unit, value, percent: project(position),
      min: range.min * units[unit] / 100,
      max: range.max * units[unit] / 100,
    };
  });

  // Make implicit endpoints explicit before scaling, so they stay at the original 0 and 100.
  const projected = (value: number) => rounded(project(value)) + '%';
  for (const [index, stop] of cssStops.entries()) {
    const [from, to] = positions[index];
    stop.size = [
      projected(from ?? to ?? parseFloat(bounds[index].from)),
      from !== null && to !== null ? projected(to) : '',
    ];
  }
  return { handles, range, cssStops };
};

// Alternate crowded handles above and below the track, keeping their exact x coordinates.
export const handleRows = (offsets: number[]) => {
  const ends: number[] = [];
  const rows: number[] = [];
  const sorted = offsets.map((x, index) => ({ x, index })).sort((a, b) => a.x - b.x);
  for (const { x, index } of sorted) {
    let lane = 0;
    while (x < ends[lane]) lane++;
    ends[lane] = x + 26;
    rows[index] = lane % 2 ? -(lane + 1) / 2 : lane / 2;
  }
  return rows;
};

export const offsetStop = (size: GradientStopColor['size'], value: number, delta: number): GradientStopColor['size'] => {
  const next = rounded(value + delta);
  if (next === value) return size;
  if (!size[0] && size[1]) return ['', next + stopUnit(size[1])];
  return moveStop(size, next);
};
