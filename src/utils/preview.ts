export type PreviewSize = { width: number; height: number };

export const previewScale = (mode: string, viewport: PreviewSize, available: PreviewSize) => {
  const width = available.width / Math.max(1, viewport.width);
  const height = available.height / Math.max(1, viewport.height);
  const scale = mode === 'fit' ? Math.min(width, height)
    : mode === 'cover' ? Math.max(width, height)
    : mode === 'width' ? width : mode === 'height' ? height : Number(mode) / 100;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
};
