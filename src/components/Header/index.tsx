import { useEffect, useRef, useState } from 'react';
import { useGradientContext } from 'contexts/GradientsContext/context';
import Icon from 'components/Icon';
import { SourceLink } from 'components/ProjectLinks';
import CssExportDialog from 'components/CssExportDialog';

const Header = () => {
  const { responsiveCss, newComposition, undo, redo, canUndo, canRedo } = useGradientContext();
  const [exportOpen,setExportOpen] = useState(false);
  const exportButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (document.getElementById('studioHeader')?.inert || document.querySelector('dialog[open]')) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.closest('input, textarea, select') || target.isContentEditable)) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [undo, redo]);

  const closeExport = () => {
    setExportOpen(false);
    requestAnimationFrame(() => exportButton.current?.focus());
  };

  return (
    <>
      <header id="studioHeader">
        <div className="brand"><h1>gradspan</h1><SourceLink /></div>
        <div className="actions">
          <button type="button" className="new-composition" aria-label="New composition" title="New composition (undoable)" onClick={newComposition}>
            <Icon name="plus" /><span>New</span>
          </button>
          <button className="icon-button" type="button" aria-label="Undo" title="Undo (Ctrl/⌘ Z)" disabled={!canUndo} onClick={undo}><Icon name="undo" /></button>
          <button className="icon-button" type="button" aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)" disabled={!canRedo} onClick={redo}><Icon name="redo" /></button>
          <span className="divider" />
          <button className="primary" type="button" ref={exportButton} disabled={!responsiveCss} aria-haspopup="dialog" onClick={() => setExportOpen(true)}>
            <Icon name="code" />Export CSS
          </button>
        </div>
      </header>
      {exportOpen && <CssExportDialog css={responsiveCss} onClose={closeExport} />}
    </>
  );
};

export default Header;
