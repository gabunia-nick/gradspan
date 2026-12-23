import { useRef, useState } from 'react';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { MAX_PREVIEW_WIDTH, MAX_PREVIEW_HEIGHT } from '../../utils/breakpoint';

type Props = {
  axis: 'width' | 'height';
  value: number;
  onChange: (size: number) => void;
  expanded: boolean;
};

type Drag = { pointer: number; x: number; y: number; start: number; direction?: 'x' | 'y' };

const PreviewDimension = ({ axis, value, onChange, expanded }: Props) => {
  const { beginEdit, endEdit, cancelEdit } = useGradientContext();
  const [draft, setDraft] = useState<string | null>(null);
  const initial = useRef(value);
  const discard = useRef(false);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const label = `Preview ${axis}`;
  const max = axis === 'width' ? MAX_PREVIEW_WIDTH : MAX_PREVIEW_HEIGHT;
  const clamp = (size: number) => Math.max(0, Math.min(max, Math.round(size)));

  const cancelDrag = () => {
    if (!drag.current) return;
    onChange(drag.current.start);
    drag.current = null;
  };

  return (
    <label className="preview-width" title={expanded ? `Drag to adjust ${axis} or click to type` : label}>
      {!expanded && <span>{label}</span>}
      <span className="width-entry" data-axis={axis} tabIndex={expanded ? -1 : undefined}
        onPointerDown={event => {
          if (!expanded || event.button !== 0 || !event.isPrimary) return;
          dragged.current = false;
          // Leave text selection alone once the number field is being edited.
          if (event.target instanceof HTMLInputElement && event.target === document.activeElement) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, start: value };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = drag.current;
          if (!start || start.pointer !== event.pointerId) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (!start.direction) {
            // Lock the gesture once it clears the click threshold.
            const vertical = axis === 'height' && Math.abs(dy) > Math.abs(dx);
            if (Math.abs(vertical ? dy : dx) < 3) return;
            start.direction = vertical ? 'y' : 'x';
            dragged.current = true;
          }
          const delta = start.direction === 'y' ? dy : dx;
          onChange(clamp(start.start + delta));
        }}
        onPointerUp={event => {
          if (drag.current?.pointer === event.pointerId) drag.current = null;
        }}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
        onClick={event => {
          if (dragged.current) event.preventDefault();
          // Capturing the pointer suppresses native focus on a touch tap.
          else if (expanded && event.target instanceof HTMLInputElement) event.target.focus();
        }}
        onKeyDown={event => {
          if (drag.current && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            dragged.current = true;
            cancelDrag();
          }
        }}>
        {expanded && <span aria-hidden="true">{axis === 'width' ? 'W' : 'H'}</span>}
        <input type="number" aria-label={label} min="0" max={max} step="1" value={draft ?? String(value)}
          onFocus={() => {
            initial.current = value;
            if (!expanded) beginEdit();
          }}
          onChange={event => {
            const { value: text, valueAsNumber: size } = event.currentTarget;
            setDraft(text);
            if (Number.isInteger(size) && size >= 0 && size <= max) onChange(size);
          }}
          onBlur={event => {
            setDraft(null);
            if (discard.current) {
              discard.current = false;
              if (expanded) onChange(initial.current);
              else cancelEdit();
              return;
            }
            if (!expanded) endEdit();
            const size = event.currentTarget.valueAsNumber;
            if (Number.isFinite(size)) onChange(clamp(size));
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              discard.current = true;
              event.currentTarget.blur();
            }
          }} />
        <span>px</span>
      </span>
    </label>
  );
};

export default PreviewDimension;
