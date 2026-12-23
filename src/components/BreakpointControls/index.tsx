import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePopper } from 'react-popper';
import DirectionSwitcher from './DirectionSwitcher';
import Icon from 'components/Icon';
import { useGradientContext } from 'contexts/GradientsContext/context';
import type { Breakpoint } from 'types/breakpoint';
import { listenForOutsidePointer } from '../../utils/dismiss';
import { MAX_PREVIEW_WIDTH, MAX_PREVIEW_HEIGHT, isDesktopFirst, sortedBreakpoints, validateBreakpoint } from '../../utils/breakpoint';

const nextWidth = (breakpoints: Breakpoint[]) => {
  const widths = isDesktopFirst(breakpoints) ? [1024, 640] : [640, 1024];
  const unused = widths.find(width => !breakpoints.some(point => point.minWidth === width && !point.minHeight));
  if (unused !== undefined) return unused;

  let width = Math.min(MAX_PREVIEW_WIDTH, Math.max(...breakpoints.map(point => point.minWidth)) + 256);
  while (width > 1 && breakpoints.some(point => point.minWidth === width)) width--;
  return width;
};

type SettingsProps = { point?: Breakpoint; anchor: HTMLButtonElement; onClose: (restoreFocus?: boolean) => void };

const BreakpointSettings = ({ point, anchor, onClose }: SettingsProps) => {
  const { breakpoints, addBreakpoint, updateBreakpoint, removeBreakpoint } = useGradientContext();
  const inputId = useId();
  const desktop = isDesktopFirst(breakpoints);
  const widthLabel = desktop ? 'Viewport width below' : 'Minimum viewport width';
  const heightLabel = desktop ? 'Viewport height below' : 'Minimum viewport height';
  const [name, setName] = useState(point?.name ?? '');
  const [minimum, setMinimum] = useState(() => String(point?.minWidth ?? nextWidth(breakpoints)));
  const [minimumHeight,setMinimumHeight] = useState(String(point?.minHeight ?? 0));
  const [error, setError] = useState('');
  const nameError = !!error && !name.trim();
  const sizeError = !!error && !nameError;
  const errorId = `${inputId}-error`;
  const [popover, setPopover] = useState<HTMLDivElement | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const { styles, attributes } = usePopper(anchor, popover, {
    placement: 'bottom-end', strategy: 'fixed',
    modifiers: [{ name: 'offset', options: { offset: [0, 12] } }, { name: 'preventOverflow', options: { padding: 12, altAxis: true } }],
  });

  useEffect(() => {
    nameInput.current?.focus();
    const dismiss = listenForOutsidePointer([popover, anchor], () => onClose(false));
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { event.preventDefault(); event.stopPropagation(); onClose(); }
    };
    document.addEventListener('keydown', escape, true);
    return () => { dismiss(); document.removeEventListener('keydown', escape, true); };
  }, [popover, anchor, onClose]);

  return createPortal(
    <div className="breakpoint-popover" ref={setPopover} style={styles.popper} {...attributes.popper} role="dialog" aria-label={point ? `${point.name} breakpoint settings` : 'New breakpoint settings'}>
      <div className="popover-heading"><h3>{point ? 'Breakpoint settings' : 'Add breakpoint'}</h3><button type="button" className="icon-button" aria-label="Close breakpoint settings" onClick={() => onClose()}><Icon name="close" /></button></div>
      <form noValidate onSubmit={event => {
        event.preventDefault();
        const definition = { name: name.trim(), minWidth: Number(minimum), minHeight: Number(minimumHeight) };
        const problem = definition.name && (!minimum.trim() || !minimumHeight.trim())
          ? 'Enter both thresholds. Use 0 for an unrestricted axis.'
          : validateBreakpoint(breakpoints, definition, point?.id);
        if (problem) {
          setError(problem);
          if (!definition.name) nameInput.current?.focus();
          return;
        }
        if (point) updateBreakpoint(point.id, definition); else addBreakpoint(definition);
        onClose();
      }}>
        <label htmlFor={`${inputId}-name`}>Name</label>
        <input ref={nameInput} id={`${inputId}-name`} aria-label="Breakpoint name" value={name} required maxLength={60}
          aria-invalid={nameError} aria-describedby={nameError ? errorId : undefined}
          onChange={event => { setName(event.target.value); setError(''); }} />
        <label htmlFor={`${inputId}-width`}>{widthLabel}</label>
        <div className="width-field"><input id={`${inputId}-width`} type="number" min="0" max={MAX_PREVIEW_WIDTH} step="1" disabled={point?.id === 'base'} value={minimum} onChange={event => { setMinimum(event.target.value); setError(''); }} aria-invalid={sizeError} aria-describedby={sizeError ? errorId : undefined} /><span>px</span></div>
        <label htmlFor={`${inputId}-height`}>{heightLabel}</label>
        <div className="width-field"><input id={`${inputId}-height`} type="number" min="0" max={MAX_PREVIEW_HEIGHT} step="1" disabled={point?.id === 'base'} value={minimumHeight} onChange={event => { setMinimumHeight(event.target.value); setError(''); }} aria-invalid={sizeError} aria-describedby={sizeError ? errorId : undefined} /><span>px</span></div>
        <p className="dimension-help">Both conditions must match. Use 0 for any width or height.</p>
        {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
        <div className="popover-actions">
          {point && <button type="button" className="delete-breakpoint" disabled={point.id === 'base'} aria-label={`Delete ${point.name} breakpoint`} title={point.id === 'base' ? 'Base is always present' : 'Delete breakpoint'} onClick={() => { removeBreakpoint(point.id); onClose(); }}><Icon name="trash" /></button>}
          <button type="button" className="secondary" onClick={() => onClose()}>Cancel</button><button type="submit" className="primary">{point ? 'Apply' : 'Add'}</button>
        </div>
      </form>
    </div>, document.body,
  );
};

type ControlsProps = {
  preview: { selectedId: string; onSelect: (id: string) => void; actions: React.ReactNode } | null;
};

const BreakpointControls = ({ preview }: ControlsProps) => {
  const { breakpoints, activeBreakpoint, selectBreakpoint } = useGradientContext();
  const previewOnly = preview !== null;
  const selectedId = preview?.selectedId ?? activeBreakpoint.id;
  const selectTab = preview?.onSelect ?? selectBreakpoint;
  const [menu, setMenu] = useState<{ id: string | null; anchor: HTMLButtonElement } | null>(null);
  const operator = isDesktopFirst(breakpoints) ? '<' : '≥';
  const addButton = useRef<HTMLButtonElement>(null);
  const tabs = useRef<HTMLOListElement>(null);
  useEffect(() => { if (previewOnly) setMenu(null); }, [previewOnly]);
  useEffect(() => {
    const list = tabs.current;
    if (!list) return;
    const revealSelection = () => {
      const selected = list.querySelector('.selected');
      if (!selected) return;
      const bounds = list.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      if (item.left < bounds.left) list.scrollLeft += item.left - bounds.left - 4;
      else if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right + 4;
    };
    revealSelection();
    const observer = new ResizeObserver(revealSelection);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selectedId, breakpoints.length, operator]);
  const point = menu?.id ? breakpoints.find(item => item.id === menu.id) : undefined;
  const close = (restoreFocus = true) => {
    const anchor = menu?.anchor;
    setMenu(null);
    if (restoreFocus) requestAnimationFrame(() => (anchor?.isConnected ? anchor : addButton.current)?.focus());
  };

  return (
    <>
      <nav className="breakpoint-controls" aria-label="Breakpoint views">
        {!previewOnly && <DirectionSwitcher />}
        <ol className="breakpoint-tabs" ref={tabs}>
          {sortedBreakpoints(breakpoints).map(item => <li key={item.id} className={`breakpoint-tab ${selectedId === item.id ? 'selected' : ''}`}>
            <button type="button" className="choose-breakpoint" aria-pressed={selectedId === item.id} onClick={() => { setMenu(null); selectTab(item.id); }}><span>{item.name}</span><small>{item.id === 'base' ? (breakpoints.length === 1 ? 'All sizes' : 'Default') : <>{item.minWidth > 0 && <span>W {operator} {item.minWidth} px</span>}{(item.minHeight ?? 0) > 0 && <span>H {operator} {item.minHeight} px</span>}</>}</small></button>
            {!previewOnly && <button type="button" className="tab-settings" aria-label={`Settings for ${item.name}`} title={`Edit ${item.name} breakpoint`} aria-expanded={menu?.id === item.id} onClick={event => {
              if (menu?.id === item.id) { close(); return; }
              setMenu({ id: item.id, anchor: event.currentTarget });
            }}><Icon name="settings" /></button>}
          </li>)}
        </ol>
        {previewOnly ? preview.actions : <button className="add-breakpoint" type="button" ref={addButton} aria-label="Add breakpoint" title="Add a breakpoint or customize its conditions" aria-expanded={!!menu && menu.id === null} onClick={event => menu?.id === null ? close() : setMenu({ id: null, anchor: event.currentTarget })}><Icon name="plus" /><span>Add breakpoint</span></button>}
      </nav>
      {!previewOnly && menu && (!menu.id || point) && <BreakpointSettings key={menu.id ?? 'new'} point={point} anchor={menu.anchor} onClose={close} />}
    </>
  );
};

export default BreakpointControls;
