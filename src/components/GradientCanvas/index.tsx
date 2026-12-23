import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGradientContext } from 'contexts/GradientsContext/context';
import CompositionSizing from 'components/CompositionSizing';
import { compositionLayout } from '../../utils/sizing';
import BreakpointControls from 'components/BreakpointControls';
import Icon from 'components/Icon';
import RadialPositionHandle from 'components/RadialPositionHandle';
import { GradientType } from 'types/gradient';
import { previewSizeFor } from '../../utils/breakpoint';
import PreviewDimension from './PreviewDimension';
import { previewScale, type PreviewSize } from '../../utils/preview';
import { previewDocument, previewStyles } from '../../utils/gradient';

type ExpandedPreview = {
  previewWidth: number;
  previewHeight: number;
  breakpointId: string;
};

const GradientCanvas = () => {
  const editor = useGradientContext();
  const { breakpoints, sizing, selectedGradient, setPreviewWidth, setPreviewHeight, responsiveCss, activeBreakpoint, undo, redo } = editor;
  // A full-screen viewport can cross media queries without changing the editing target.
  const [preview, setPreview] = useState<ExpandedPreview | null>(null);
  const expanded = preview !== null;
  const { previewWidth, previewHeight } = preview ?? editor;
  const [checkerboard, setCheckerboard] = useState(false);
  const [zoom, setZoom] = useState('fit');
  const [available, setAvailable] = useState<PreviewSize | null>(null);
  // Seed the static preview once. Editing updates the stylesheet without reloading the iframe.
  const [frameSource] = useState(() => previewDocument(responsiveCss, checkerboard));
  const stage = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const heightDrag = useRef<{ y:number; height:number; scale:number } | null>(null);
  const drag = useRef<{ x: number; width: number; scale: number } | null>(null);
  const horizontalPadding = expanded ? 32 : 48;
  const verticalPadding = expanded ? 32 : 24;
  const viewport = { width: previewWidth, height: previewHeight };
  const fitting = previewScale('fit', viewport, available ?? viewport);
  const scale = previewScale(zoom, viewport, available ?? viewport);
  // Before ResizeObserver runs, fit the initial composition with container units.
  const shellStyle = available ? { width: previewWidth * scale, height: previewHeight * scale } : {
    width: `min(100cqw - ${horizontalPadding}px, (100cqh - ${verticalPadding}px) * ${previewWidth / previewHeight})`,
    aspectRatio: `${previewWidth} / ${previewHeight}`,
  };
  const layout = compositionLayout(sizing, viewport);
  const updatePreview = useCallback(() => {
    const style = frame.current?.contentDocument?.querySelector('style');
    if (style) style.textContent = previewStyles(responsiveCss, checkerboard);
  }, [responsiveCss, checkerboard]);
  useLayoutEffect(updatePreview, [updatePreview]);
  const exitExpanded = useCallback(() => {
    setPreview(null);
    requestAnimationFrame(() => expandButton.current?.focus());
  }, []);

  // A prerendered frame may already have fired its load event before hydration.
  const connectFrame = useCallback(() => {
    const view = frame.current?.contentWindow;
    if (!view) return;
    view.onkeydown = event => {
      if (frame.current?.closest('.expanded')) {
        if (event.key === 'Escape') exitExpanded();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
    };
  }, [exitExpanded, redo, undo]);
  useEffect(connectFrame, [connectFrame]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setAvailable({ width: Math.max(1, element.clientWidth - horizontalPadding), height: Math.max(1, element.clientHeight - verticalPadding) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [horizontalPadding, verticalPadding]);
  useEffect(() => {
    if (!expanded) return;
    const before = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    const background = Array.from(window.document.querySelectorAll<HTMLElement>('#studioHeader, #inspector'));
    const inertBefore = background.map(element => element.inert);
    background.forEach(element => { element.inert = true; });
    const focus = requestAnimationFrame(() => window.document.querySelector<HTMLButtonElement>('#workspace .choose-breakpoint[aria-pressed="true"]')?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !window.document.querySelector('.breakpoint-popover')) exitExpanded();
    };
    window.document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(focus);
      window.document.removeEventListener('keydown', onKey);
      window.document.body.style.overflow = before;
      background.forEach((element, index) => { element.inert = inertBefore[index]; });
    };
  }, [expanded, exitExpanded]);

  const resizePreview = (dimension: 'previewWidth' | 'previewHeight', size: number) => {
    setPreview(current => current && { ...current, [dimension]: size });
  };

  const dimensions = (
    <>
      <PreviewDimension axis="width" value={previewWidth} expanded={expanded}
        onChange={expanded ? width => resizePreview('previewWidth', width) : setPreviewWidth} />
      <PreviewDimension axis="height" value={previewHeight} expanded={expanded}
        onChange={expanded ? height => resizePreview('previewHeight', height) : setPreviewHeight} />
    </>
  );

  const zoomSelector = (
    <select aria-label="Canvas zoom" value={zoom} onChange={event => setZoom(event.target.value)}>
      <option value="fit">{expanded || !available ? 'Fit' : `Fit (${Math.round(fitting * 100)}%)`}</option>
      <option value="100">100%</option><option value="75">75%</option><option value="50">50%</option><option value="25">25%</option>
    </select>
  );

  return (
    <section id="workspace" className={`responsive-workspace ${expanded ? 'expanded' : ''}`} aria-labelledby="canvasHeading">
      {expanded ? <h2 id="canvasHeading" className="preview-heading">Gradient preview</h2> : <div className="canvas-toolbar">
        <div className="canvas-heading"><h2 id="canvasHeading">Canvas</h2><span className="badge">{breakpoints.length === 1 ? 'All sizes' : 'Responsive'}</span></div>
        <div className="canvas-actions">
          {dimensions}
          <CompositionSizing />
          <button type="button" className="icon-button" aria-label="Show transparency grid" aria-pressed={checkerboard} title="Transparency grid" onClick={() => setCheckerboard(!checkerboard)}><Icon name="grid" /></button>
          <button type="button" className="icon-button" ref={expandButton} aria-label="Expand canvas" title="Expand canvas" onClick={() => setPreview({ previewWidth, previewHeight, breakpointId: activeBreakpoint.id })}><Icon name="expand" /></button>
          {zoomSelector}
        </div>
      </div>}
      <BreakpointControls preview={preview && {
        selectedId: preview.breakpointId,
        onSelect: breakpointId => setPreview({ breakpointId, ...previewSizeFor(breakpoints, breakpointId) }),
        actions: <>
          {dimensions}
          {zoomSelector}
          <button type="button" className="icon-button exit-expanded" aria-label="Exit expanded canvas" title="Exit (Esc)" onClick={exitExpanded}><Icon name="close" /></button>
        </>,
      }} />
      <div className="canvas-frame" data-zoom={zoom} ref={stage} style={available ? undefined : { containerType: 'size' }}>
        <div className="canvas-surface" style={zoom === 'fit' ? undefined : {
          minWidth: previewWidth * scale + horizontalPadding,
          minHeight: previewHeight * scale + verticalPadding,
        }}>
          <div className="preview-shell" style={shellStyle}>
            <div id="canvas" className={checkerboard ? 'checkerboard' : ''}>
              <iframe ref={frame} title="Gradient preview" sandbox="allow-same-origin" srcDoc={frameSource}
                style={available ? { width: previewWidth, height: previewHeight, transform: `scale(${scale})` } : { width: '100%', height: '100%' }}
                onLoad={() => { updatePreview(); connectFrame(); }} />
            </div>
            {!expanded && previewWidth > 0 && previewHeight > 0 && selectedGradient?.visible && selectedGradient.type === GradientType.RADIAL && (
              <div className="composition-overlay">
                <div className="composition-handles" style={{ left: layout.x * scale + 22, top: layout.y * scale + 22, width: layout.width * layout.scale * scale, height: layout.height * layout.scale * scale }}>
                  <RadialPositionHandle key={`${selectedGradient.id}-${activeBreakpoint.id}-${sizing.mode}`} gradient={selectedGradient} width={layout.width} height={layout.height} frame={frame} />
                </div>
              </div>
            )}
            {!expanded && <button type="button" className="resize-preview" aria-label="Resize preview width" title="Drag to resize · Arrow keys adjust width" onPointerDown={event => {
              if (event.button !== 0) return;
              event.preventDefault();
              drag.current = { x: event.clientX, width: previewWidth, scale };
              event.currentTarget.setPointerCapture(event.pointerId);
            }} onPointerMove={event => {
              if (drag.current) setPreviewWidth(drag.current.width + (event.clientX - drag.current.x) * 2 / drag.current.scale);
            }} onPointerUp={event => { drag.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drag.current = null; }} onKeyDown={event => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); setPreviewWidth(previewWidth + (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 100 : 10)); }
            }}><span /></button>}
            {!expanded && <button type="button" className="resize-preview-height" aria-label="Resize preview height" title="Drag to resize height · Arrow keys adjust height" onPointerDown={event => {
              if (event.button !== 0) return;
              event.preventDefault(); heightDrag.current = { y:event.clientY,height:previewHeight,scale };
              event.currentTarget.setPointerCapture(event.pointerId);
            }} onPointerMove={event => { if (heightDrag.current) setPreviewHeight(heightDrag.current.height+(event.clientY-heightDrag.current.y)/heightDrag.current.scale); }}
            onPointerUp={event => { heightDrag.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { heightDrag.current = null; }}
            onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setPreviewHeight(previewHeight+(event.key === 'ArrowDown' ? 1 : -1)*(event.shiftKey ? 100 : 10)); } }}><span /></button>}
          </div>
        </div>
      </div>
    </section>
  );
};

export default GradientCanvas;
