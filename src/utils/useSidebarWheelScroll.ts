import { useEffect } from 'react';

// scrollTop can be fractional even though both height measurements are rounded.
const canScroll = (element: HTMLElement, delta: number) =>
  delta < 0 ? element.scrollTop > 0 : element.scrollHeight - element.clientHeight - element.scrollTop > 1;

// Wheel events in the preview iframe do not bubble to the editor document.
export const useSidebarWheelScroll = () => {
  useEffect(() => {
    const inspector = document.getElementById('inspector');
    const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Gradient preview"]');
    const canvas = frame?.closest<HTMLElement>('.canvas-frame');
    if (!inspector) return;

    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
          inspector.inert || document.querySelector('dialog[open]')) return;

      // Firefox can choose different delta units depending on which property is read first.
      const { deltaMode, deltaY, deltaX } = event;
      if (!deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return;
      const target = event.target as Element | null;
      if (target?.nodeType === 1 && target.closest('select, [role="dialog"], [role="listbox"], [role="menu"]')) return;

      const list = inspector.querySelector<HTMLElement>('#layersList ol');
      // Let the browser handle the list directly, including chaining to the inspector.
      if (list?.contains(target)) return;

      const overInspector = inspector.contains(target);
      let destination = inspector;
      if (!overInspector && canvas && canvas.dataset.zoom !== 'fit' && canScroll(canvas, deltaY)) {
        destination = canvas;
      } else if (!canScroll(inspector, deltaY)) {
        // The initial sample can fit the inspector while its layer list still overflows.
        if (!list || !canScroll(list, deltaY)) return;
        const bounds = list.getBoundingClientRect();
        const viewport = inspector.getBoundingClientRect();
        if (bounds.bottom <= viewport.top || bounds.top >= viewport.bottom) return;
        destination = list;
      } else if (overInspector) {
        return;
      }

      const unit = deltaMode === WheelEvent.DOM_DELTA_LINE
        ? parseFloat(getComputedStyle(destination).lineHeight) || 16
        : deltaMode === WheelEvent.DOM_DELTA_PAGE ? destination.clientHeight : 1;
      event.preventDefault();
      destination.scrollTop += deltaY * unit;
    };

    let frameDocument: Document | null = null;
    const attachFrame = () => {
      frameDocument?.removeEventListener('wheel', onWheel);
      frameDocument = frame?.contentDocument ?? null;
      frameDocument?.addEventListener('wheel', onWheel, { passive: false });
    };
    document.addEventListener('wheel', onWheel, { passive: false });
    frame?.addEventListener('load', attachFrame);
    attachFrame();
    return () => {
      document.removeEventListener('wheel', onWheel);
      frameDocument?.removeEventListener('wheel', onWheel);
      frame?.removeEventListener('load', attachFrame);
    };
  }, []);
};
