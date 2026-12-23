import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePopper } from 'react-popper';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ColorPicker from './ColorPicker';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { GradientStopColor } from 'types/gradient';
import DraggableInput from 'components/DraggableInput';
import Icon from 'components/Icon';
import { listenForOutsidePointer } from '../../utils/dismiss';

type Props = GradientStopColor & { id: number; gradientId: number; index: number; canRemove: boolean };
const StopColor = ({ id, gradientId, color, size, index, canRemove }: Props) => {
  const { updateStopColor, removeStopColor, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState<HTMLButtonElement | null>(null);
  const [popper, setPopper] = useState<HTMLDivElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const discardHex = useRef(false);
  const [hex, setHex] = useState<string>(color);
  const { styles, attributes: popperAttributes } = usePopper(reference, popper, {
    placement: 'right-start', strategy: 'fixed', modifiers: [{ name: 'offset', options: { offset: [0, 12] } }, { name: 'preventOverflow', options: { padding: 12, altAxis: true, tether: false } }],
  });
  useEffect(() => setHex(color), [color]);
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const dismiss = listenForOutsidePointer([popper, reference], () => {
      if (document.activeElement instanceof HTMLInputElement && popper?.contains(document.activeElement)) {
        document.activeElement.blur();
      }
      setOpen(false);
    });
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { setOpen(false); reference?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { dismiss(); document.removeEventListener('keydown', key); };
  }, [open, popper, reference]);
  const updateSize = (value: string, axis: 0 | 1) => {
    const next: [string, string] = [...size];
    next[axis] = value;
    updateStopColor(gradientId, id, { size: next });
  };
  const offsetSize = (value: number, axis: 0 | 1) => updateSize(`${value}${size[axis].match(/(?:%|px|em|rem|vw|vh)$/)?.[0] || '%'}`, axis);
  const normalize = (value: string) => value === '' ? '' : /^-?\d+(\.\d+)?(%|px|em|rem|vw|vh)?$/.test(value)
    ? (/^-?[\d.]+$/.test(value) ? `${value}%` : value) : null;
  return (
    <li className="stop-color" ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined }}>
      <button className="color-swatch" type="button" ref={setReference} onClick={() => setOpen(!open)} aria-label={`Choose color for stop ${index + 1}`} aria-expanded={open}>
        <span style={{ backgroundColor: color }} />
      </button>
      <input className="hex" aria-label={`Stop ${index + 1} color`} value={hex.toUpperCase()} onFocus={beginEdit} onKeyDown={event => {
        if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { discardHex.current = true; event.currentTarget.blur(); }
        if (event.key === 'Enter') event.currentTarget.blur();
      }} spellCheck={false} onChange={event => {
        const next = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`;
        setHex(next);
        if (/^#([\da-f]{6}|[\da-f]{8})$/i.test(next)) updateStopColor(gradientId, id, { color: next as `#${string}` });
      }} onBlur={() => {
        if (discardHex.current) {
          discardHex.current = false;
          cancelEdit();
          setHex(color);
          return;
        }
        if (/^#([\da-f]{3}|[\da-f]{4})$/i.test(hex)) {
          const expanded = `#${hex.slice(1).split('').map(character => character + character).join('')}` as `#${string}`;
          updateStopColor(gradientId, id, { color: expanded });
        } else setHex(color);
        endEdit();
      }} />
      <DraggableInput compact label={`Stop ${index + 1} from`} value={size[0]} normalize={normalize} onCommit={value => updateSize(value, 0)} onDragChange={value => offsetSize(value, 0)} />
      <DraggableInput compact label={`Stop ${index + 1} to`} value={size[1]} normalize={normalize} onCommit={value => updateSize(value, 1)} onDragChange={value => offsetSize(value, 1)} />
      <button type="button" className="icon-button remove-stop" disabled={!canRemove} aria-label={`Remove color stop ${index + 1}`} title={canRemove ? 'Remove color stop' : 'Keep at least two color stops at every breakpoint'} onClick={() => removeStopColor(gradientId, id)}><Icon name="close" /></button>
      <button type="button" className="drag-handle" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move color stop ${index + 1}`}><Icon name="grip" /></button>
      {open && createPortal(<div className="color-popover" ref={setPopper} style={styles.popper} {...popperAttributes.popper} role="dialog" aria-label={`Color picker for stop ${index + 1}`}>
        <div className="popover-heading"><span>Choose a color</span><button type="button" ref={closeButton} className="icon-button" aria-label="Close color picker" onClick={() => { setOpen(false); reference?.focus(); }}><Icon name="close" /></button></div>
        <ColorPicker color={color} onChange={next => updateStopColor(gradientId, id, { color: next })} />
      </div>, document.body)}
    </li>
  );
};

export default StopColor;
