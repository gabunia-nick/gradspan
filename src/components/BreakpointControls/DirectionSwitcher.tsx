import { useId, useRef } from 'react';
import Icon from 'components/Icon';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { isDesktopFirst } from '../../utils/breakpoint';

const DirectionSwitcher = () => {
  const { breakpoints, setDesktopFirst } = useGradientContext();
  const desktop = isDesktopFirst(breakpoints);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const confirm = breakpoints.some(point => point.id !== 'base' && (
    point.overrides.layerOrder || Object.keys(point.overrides.layers).length || Object.keys(point.sizing ?? {}).length
  ));

  return (
    <div className="direction-switcher" role="group" aria-label="Breakpoint direction">
      {[false, true].map(value => {
        const name = value ? 'Desktop first' : 'Mobile first';
        return (
          <button key={name} type="button" aria-label={name} aria-pressed={desktop === value}
            onClick={() => {
              if (desktop === value) return;
              if (confirm) dialog.current?.showModal();
              else setDesktopFirst(value);
            }}>
            <Icon name={value ? 'monitor' : 'phone'} />
            <span role="tooltip">{name}</span>
          </button>
        );
      })}
      <dialog ref={dialog} aria-labelledby={title}>
        <form method="dialog">
          <h3 id={title}>Switch to {desktop ? 'mobile' : 'desktop'} first?</h3>
          <p>Your overrides will be reorganized to preserve the design. Combined width and height rules may need extra breakpoints.</p>
          <div className="popover-actions">
            <button type="submit" className="secondary">Cancel</button>
            <button type="submit" className="primary" onClick={() => setDesktopFirst(!desktop)}>Switch direction</button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

export default DirectionSwitcher;
