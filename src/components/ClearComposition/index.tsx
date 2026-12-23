import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePopper } from 'react-popper';
import Icon from 'components/Icon';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { listenForOutsidePointer } from '../../utils/dismiss';

const ClearComposition = () => {
  const { canClearComposition, clearComposition } = useGradientContext();
  const [open,setOpen] = useState(false);
  const [anchor,setAnchor] = useState<HTMLButtonElement | null>(null);
  const [popover,setPopover] = useState<HTMLDivElement | null>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { styles,attributes } = usePopper(anchor,popover,{
    placement:'bottom-start',strategy:'fixed',
    modifiers:[{ name:'offset',options:{ offset:[0,12] } },{ name:'preventOverflow',options:{ padding:12,altAxis:true } }],
  });
  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => {
      if (anchor?.isConnected && !anchor.disabled) anchor.focus();
      else document.querySelector<HTMLButtonElement>('#layersList .add-button')?.focus();
    });
  },[anchor]);
  useEffect(() => {
    if (!open) return;
    if (!canClearComposition) { close(false); return; }
    cancelButton.current?.focus();
    const dismiss = listenForOutsidePointer([anchor,popover],() => close(false));
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { event.preventDefault(); event.stopPropagation(); close(); }
    };
    const scroll = () => close(false);
    const inspector = document.getElementById('inspector');
    const observer = new MutationObserver(() => { if (inspector?.inert) close(false); });
    if (inspector) observer.observe(inspector,{ attributes:true,attributeFilter:['inert'] });
    inspector?.addEventListener('scroll',scroll);
    document.addEventListener('keydown',escape,true);
    return () => {
      dismiss(); observer.disconnect();
      inspector?.removeEventListener('scroll',scroll);
      document.removeEventListener('keydown',escape,true);
    };
  },[open,canClearComposition,anchor,popover,close]);

  return <>
    <button type="button" className="clear-all" ref={setAnchor} aria-label="Clear all layers" title="Clear layers across every breakpoint"
      disabled={!canClearComposition} aria-expanded={open} aria-haspopup="dialog" onClick={() => open ? close() : setOpen(true)}>
      <Icon name="trash" />Clear all
    </button>
    {open && createPortal(<div className="clear-composition-popover" ref={setPopover} style={styles.popper} {...attributes.popper}
      role="dialog" aria-labelledby={`${id}-heading`} aria-describedby={`${id}-description`}>
      <h3 id={`${id}-heading`}>Start with an empty gradient?</h3>
      <p id={`${id}-description`}>Remove all layers across every breakpoint. Keep your breakpoint definitions and composition sizing.</p>
      <div className="clear-actions">
        <button type="button" className="cancel-clear" ref={cancelButton} onClick={() => close()}>Cancel</button>
        <button type="button" className="confirm-clear" onClick={() => { clearComposition(); close(); }}>Clear layers</button>
      </div>
    </div>,document.body)}
  </>;
};
export default ClearComposition;
