import { useRef, type CSSProperties, type RefObject } from 'react';
import RadialSizeHandles from 'components/RadialSizeHandles';
import { useGradientContext } from 'contexts/GradientsContext/context';
import type { GradientLayer, RadialGradient } from 'types/gradient';
import { movePosition, positionPixels, type PositionViewport } from '../../utils/position';

type Props = {
  gradient: GradientLayer & RadialGradient;
  width: number;
  height: number;
  frame: RefObject<HTMLIFrameElement>;
};
type Drag = {
  id: number; clientX: number; clientY: number; position: string;
  scale: number; view: PositionViewport; axis: 'x' | 'y' | null;
};

const RadialPositionHandle = ({ gradient, width, height, frame }: Props) => {
  const { updateGradient, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const overlay = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const position = gradient.position || '50% 50%';
  const [x = '50%', y = '50%'] = position.split(' ');
  const document = frame.current?.contentDocument;
  const view: PositionViewport = {
    width, height,
    fontSize: document?.body ? parseFloat(getComputedStyle(document.body).fontSize) : 16,
    rootFontSize: document?.documentElement ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 16,
  };
  const left = Math.min(width, Math.max(0, positionPixels(x, 0, view))) / width * 100;
  const top = Math.min(height, Math.max(0, positionPixels(y, 1, view))) / height * 100;
  const finish = () => {
    if (!drag.current) return;
    drag.current = null;
    endEdit();
  };
  const cancel = () => {
    if (!drag.current) return;
    drag.current = null;
    cancelEdit();
  };

  return (
    <div ref={overlay} className="radial-position" style={{ '--x': `${left}%`, '--y': `${top}%` } as CSSProperties}>
      <div className="position-guides" aria-hidden="true" />
      <RadialSizeHandles gradient={gradient} view={view} />
      <button type="button" className="position-handle" aria-label="Move radial center"
        aria-description={`X ${x}, Y ${y}. Drag to move. Shift locks an axis. Arrow keys move one pixel, or ten with Shift. Escape cancels a drag.`}
        title={`X ${x} · Y ${y} · Drag to move · Shift locks axis`}
        onPointerDown={event => {
          if (event.button !== 0 || drag.current) return;
          event.preventDefault();
          // Commit a focused sidebar input before starting the independent canvas edit.
          const focused = window.document.activeElement;
          if (focused instanceof HTMLInputElement) focused.blur();
          event.currentTarget.focus();
          beginEdit();
          drag.current = {
            id: event.pointerId, clientX: event.clientX, clientY: event.clientY, position,
            scale: (overlay.current?.getBoundingClientRect().width ?? width) / width,
            view, axis: null,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          let dx = (event.clientX - start.clientX) / start.scale;
          let dy = (event.clientY - start.clientY) / start.scale;
          if (event.shiftKey) {
            if (!start.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 1) start.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
            if (!start.axis) return;
            if (start.axis === 'x') dy = 0;
            else if (start.axis === 'y') dx = 0;
          } else start.axis = null;
          updateGradient(gradient.id, { position: movePosition(start.position, dx, dy, start.view) });
        }}
        onPointerUp={event => {
          if (drag.current?.id !== event.pointerId) return;
          finish();
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={cancel} onLostPointerCapture={finish} onBlur={finish}
        onKeyDown={event => {
          if (event.key === 'Escape' && drag.current) {
            event.preventDefault();
            event.stopPropagation();
            const pointer = drag.current.id;
            cancel();
            if (event.currentTarget.hasPointerCapture(pointer)) event.currentTarget.releasePointerCapture(pointer);
            return;
          }
          if (event.ctrlKey || event.metaKey || event.altKey) { finish(); return; }
          const step = event.shiftKey ? 10 : 1;
          const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
          const dy = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0;
          if (dx || dy) {
            event.preventDefault();
            if (drag.current) return;
            updateGradient(gradient.id, { position: movePosition(position, dx, dy, view) });
          }
        }}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span className="position-readout" aria-hidden="true">X {x} · Y {y}</span>
    </div>
  );
};

export default RadialPositionHandle;
