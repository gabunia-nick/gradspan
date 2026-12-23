import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import Icon from 'components/Icon';

type Props = { css: string; onClose: () => void };
const CssExportDialog = ({ css,onClose }: Props) => {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const code = useRef<HTMLTextAreaElement>(null);
  const outside = useRef(false);
  const [status,setStatus] = useState<'idle' | 'copying' | 'success' | 'error'>('idle');
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    return () => element.close();
  },[]);
  useEffect(() => { setStatus('idle'); },[css]);
  useEffect(() => {
    if (status !== 'success') return;
    const timer = window.setTimeout(() => setStatus('idle'),3000);
    return () => window.clearTimeout(timer);
  },[status]);
  const copy = async () => {
    setStatus('copying');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(css);
      else {
        code.current?.focus(); code.current?.select();
        if (!document.execCommand('copy')) throw new Error('Copy failed');
      }
      setStatus('success');
    } catch {
      setStatus('error');
      code.current?.focus(); code.current?.select();
    }
  };
  const isOutside = (event: PointerEvent<HTMLDialogElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  };
  return createPortal(<dialog className="css-export-dialog" ref={dialog} aria-labelledby={`${id}-heading`} aria-describedby={`${id}-description`}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onPointerDown={event => { outside.current = isOutside(event); }}
    onPointerUp={event => { if (outside.current && isOutside(event)) onClose(); outside.current = false; }}>
    <header className="export-heading">
      <div><h2 id={`${id}-heading`}>Export CSS</h2><p id={`${id}-description`}>Your complete gradient, including sizing and responsive breakpoints.</p></div>
      <button type="button" className="icon-button" aria-label="Close CSS export" autoFocus onClick={onClose}><Icon name="close" /></button>
    </header>
    <div className="export-code"><textarea ref={code} aria-label="Exported CSS" value={css} readOnly wrap="off" spellCheck={false} /></div>
    <footer className="export-actions">
      <p className={`export-status ${status === 'error' ? 'error' : ''}`} role="status">{status === 'success' ? 'CSS copied to clipboard.' : status === 'error' ? 'Could not copy automatically. The CSS is selected. Press Ctrl/⌘ C to copy it.' : <>Apply <code>.gradspan-gradient</code> to your element.</>}</p>
      <button type="button" className="primary" disabled={status === 'copying'} onClick={copy}>
        <Icon name={status === 'success' ? 'check' : 'code'} />{status === 'success' ? 'Copied!' : status === 'copying' ? 'Copying…' : 'Copy CSS'}
      </button>
    </footer>
  </dialog>,document.body);
};
export default CssExportDialog;
