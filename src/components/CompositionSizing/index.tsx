import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePopper } from 'react-popper';
import Icon from 'components/Icon';
import DraggableInput from 'components/DraggableInput';
import { useGradientContext } from 'contexts/GradientsContext/context';
import type { SizingMode } from 'types/sizing';
import { listenForOutsidePointer } from '../../utils/dismiss';

const CompositionSizing = () => {
  const { sizing, updateSizing, activeBreakpoint } = useGradientContext();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [popover, setPopover] = useState<HTMLDivElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { styles, attributes } = usePopper(anchor, popover, { placement: 'bottom-end', strategy: 'fixed', modifiers: [{ name: 'offset', options: { offset: [0, 10] } }, { name: 'preventOverflow', options: { padding: 12, altAxis: true } }] });
  useEffect(() => { setOpen(false); }, [activeBreakpoint.id]);
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const dismiss = listenForOutsidePointer([anchor, popover], () => setOpen(false));
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]') && !(event.target instanceof HTMLInputElement)) { event.preventDefault(); setOpen(false); anchor?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { dismiss(); document.removeEventListener('keydown', key); };
  }, [open, anchor, popover]);
  const dimension = (field: 'width' | 'height') => <DraggableInput label={`Design ${field}`} value={String(sizing[field])}
    normalize={value => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 10000 ? value : null}
    onCommit={value => updateSizing({ [field]: Number(value) })}
    onDragChange={value => updateSizing({ [field]: Math.max(1, Math.min(10000,value)) })} />;
  return <div className="composition-sizing">
    <label><span>Gradient size</span><select aria-label="Gradient size" value={sizing.mode} title="Sizing of the whole composition, included in Copy CSS" onChange={event => updateSizing({ mode: event.target.value as SizingMode })}>
      <option value="fill">Fill</option><option value="fit">Fit</option><option value="cover">Cover</option><option value="width">Fit Width</option><option value="height">Fit Height</option><option value="original">Original Size</option>
    </select></label>
    <button type="button" className="icon-button" ref={setAnchor} aria-label="Composition size settings" aria-expanded={open} title={`Design size ${sizing.width} × ${sizing.height} px`} onClick={() => setOpen(!open)}><Icon name="settings" /></button>
    {open && createPortal(<div ref={setPopover} className="composition-popover" role="dialog" aria-label="Composition size settings" style={styles.popper} {...attributes.popper}>
      <div className="popover-heading"><h3>Composition size</h3><button type="button" className="icon-button" aria-label="Close composition size settings" ref={closeButton} onClick={() => { setOpen(false); anchor?.focus(); }}><Icon name="close" /></button></div>
      {dimension('width')}{dimension('height')}
      <p>Design dimensions in pixels. Fit and Cover preserve these proportions in the target area.</p>
    </div>, document.body)}
  </div>;
};
export default CompositionSizing;
