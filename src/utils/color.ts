import type { GradientStopColor } from '../types/gradient.ts';

export type Hex = GradientStopColor['color'];
export type Channels = [number, number, number];

const byte = (value: number) => Math.round(value).toString(16).padStart(2, '0');
const alpha = (color: Hex) => color.slice(7) || 'ff';

export const opacity = (color: Hex) => Math.round(parseInt(alpha(color), 16) * 1000 / 255) / 10;

export const withOpacity = (color: Hex, percent: number): Hex => {
  const suffix = byte(percent * 255 / 100);
  return `#${color.slice(1, 7)}${suffix === 'ff' ? '' : suffix}`;
};

export const rgb = (color: Hex): Channels => [
  parseInt(color.slice(1, 3), 16),
  parseInt(color.slice(3, 5), 16),
  parseInt(color.slice(5, 7), 16),
];

export const withRgb = (color: Hex, channels: Channels): Hex =>
  `#${channels.map(byte).join('')}${color.slice(7)}`;

export const hsl = (color: Hex): Channels => {
  const [r, g, b] = rgb(color).map(value => value / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const delta = max - min, lightness = (max + min) / 2;
  if (!delta) return [0, 0, lightness * 100];
  const sector = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [(sector * 60 + 360) % 360, delta * 100 / (1 - Math.abs(2 * lightness - 1)), lightness * 100];
};

export const withHsl = (color: Hex, [hue, saturation, lightness]: Channels): Hex => {
  const l = lightness / 100;
  const amplitude = Math.min(l, 1 - l) * saturation / 100;
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12;
    return 255 * (l - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return withRgb(color, [channel(0), channel(8), channel(4)]);
};
