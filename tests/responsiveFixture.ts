import { createEditorState, initialHistory as baseHistory } from '../src/contexts/GradientsContext/reducer.ts';
import { GradientType, RadialGradientShape } from '../src/types/gradient.ts';
import { PREVIEW_HEIGHT } from '../src/utils/breakpoint.ts';

export const baseState = createEditorState({
  selectedId: 1,
  gradients: [
    {
      id: 1, name: 'Soft light', visible: true, type: GradientType.RADIAL,
      shape: RadialGradientShape.ELLIPSE, size: '', position: '18% 88%',
      stopColors: [
        { id: 2, color: '#d5ff78', size: ['0%', '0%'] },
        { id: 3, color: '#c9f894', size: ['20%', '20%'] },
        { id: 4, color: '#c9f89400', size: ['65%', '65%'] },
      ],
    },
    {
      id: 5, name: 'Cool foundation', visible: true, type: GradientType.LINEAR, angle: '135deg',
      stopColors: [
        { id: 6, color: '#668cde', size: ['0%', '0%'] },
        { id: 7, color: '#82c9ee', size: ['48%', '48%'] },
        { id: 8, color: '#91d8bd', size: ['100%', '100%'] },
      ],
    },
  ],
}, { width: 768, height: PREVIEW_HEIGHT, mode: 'fill' });

// Existing cascade scenarios begin after the user has added both width presets.
const { previewWidth, previewHeight } = baseState;
export const initialState = {
  ...baseState,
  breakpoints: [
    ...baseState.breakpoints,
    { id: 'medium', name: 'Medium', minWidth: 640, minHeight: 0, previewHeight, previewWidth, overrides: { layers: {} } },
    { id: 'wide', name: 'Wide', minWidth: 1024, minHeight: 0, previewHeight, previewWidth: 1440, overrides: { layers: {} } },
  ],
};
export const initialHistory = { ...baseHistory, present: initialState };
