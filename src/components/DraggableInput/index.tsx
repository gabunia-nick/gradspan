import { useGradientContext } from 'contexts/GradientsContext/context';
import { useEffect, useId, useRef, useState } from 'react';

type Props = {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  normalize: (value: string) => string | null;
  onDragChange: (value: number) => void;
  compact?: boolean;
};

const DraggableInput = ({ label, value, onCommit, normalize, onDragChange, compact = false }: Props) => {
  const { beginEdit, endEdit, cancelEdit, beginDrag } = useGradientContext();
  const id = useId();
  const [draft, setDraft] = useState(value);
  const drag = useRef<{ x: number; value: number } | null>(null);
  const editing = useRef(false);
  useEffect(() => { if (!editing.current) setDraft(value); }, [value]);
  return (
    <div className={`draggable-input ${compact ? 'compact' : ''}`}>
      <label htmlFor={id} title="Drag to adjust" onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        editing.current = false;
        beginDrag();
        drag.current = { x: event.clientX, value: Number.parseFloat(value) || 0 };
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={event => {
        if (drag.current) onDragChange(Math.round(drag.current.value + event.clientX - drag.current.x));
      }} onPointerUp={event => { drag.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drag.current = null; }}>{label}</label>
      <input id={id} type="text" value={draft} onFocus={beginEdit} spellCheck={false} onChange={event => {
        editing.current = true;
        setDraft(event.target.value);
        const normalized = normalize(event.target.value);
        if (normalized !== null) onCommit(normalized);
      }} onBlur={() => { endEdit(); editing.current = false; setDraft(value); }} onKeyDown={event => {
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') { cancelEdit(); setDraft(value); event.currentTarget.blur(); }
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          editing.current = false;
          onDragChange((Number.parseFloat(value) || 0) + (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1));
        }
      }} />
    </div>
  );
};

export default DraggableInput;
