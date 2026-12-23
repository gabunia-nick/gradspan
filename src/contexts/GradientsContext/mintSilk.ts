import { GradientType, RadialGradientShape, type GradientStopColor } from '../../types/gradient.ts';
import type { CompositionState } from './compositionReducer.ts';

export const mintSilkSize = { width: 960, height: 640, mode: 'fit' } as const;

const stop = (id: number, color: GradientStopColor['color'], percent: number): GradientStopColor & { id: number } =>
  ({ id, color, size: [`${percent}%`, ''] });

const ellipse = {
  type: GradientType.RADIAL, shape: RadialGradientShape.ELLIPSE, size: 'custom', visible: true,
} as const;

export const mintSilk: CompositionState = {
  selectedId: null,
  gradients: [
    // The two off-canvas centers place the bright edges along intersecting arcs.
    {
      ...ellipse, id: 1, name: 'Mint edge', position: '111% 119%', radiusX: '92%', radiusY: '98%',
      stopColors: [
        stop(2, '#30338d00', 54), stop(3, '#363c9970', 80), stop(4, '#5462c274', 95),
        stop(5, '#b3fff69e', 99.65), stop(6, '#e6fffbc0', 100), stop(7, '#7bcfe84a', 100.35),
        stop(8, '#84d1ec00', 122),
      ],
    },
    {
      ...ellipse, id: 9, name: 'Lime fold', position: '-9% -18%', radiusX: '85%', radiusY: '101%',
      stopColors: [
        stop(10, '#eaff8b00', 44), stop(11, '#e5ff8b75', 80), stop(12, '#f8ffcbb5', 99.5),
        stop(13, '#fdffccda', 99.9), stop(14, '#72ba9740', 100.3), stop(15, '#77aa9f00', 119),
      ],
    },
    {
      ...ellipse, id: 16, name: 'Sea glass', position: '14% 103%', radiusX: '67%', radiusY: '87%',
      stopColors: [stop(17, '#129882', 0), stop(18, '#21bca8b8', 40), stop(19, '#80ede300', 100)],
    },
    {
      ...ellipse, id: 20, name: 'Periwinkle', position: '99% 91%', radiusX: '67%', radiusY: '113%',
      stopColors: [stop(21, '#4335a8', 0), stop(22, '#626ceb', 35), stop(23, '#6e98fb00', 100)],
    },
    {
      id: 24, name: 'Citrus wash', visible: true, type: GradientType.LINEAR, angle: '124deg',
      stopColors: [
        stop(25, '#d5ff78', 5), stop(26, '#91d8bd', 42), stop(27, '#85e6e1', 60), stop(28, '#a4b5fc', 100),
      ],
    },
  ],
};
