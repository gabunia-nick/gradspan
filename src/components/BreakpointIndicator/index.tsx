import { isDesktopFirst } from '../../utils/breakpoint';
import { useGradientContext } from 'contexts/GradientsContext/context';

const BreakpointIndicator = () => {
  const { breakpoints, activeBreakpoint } = useGradientContext();
  if (breakpoints.length === 1) return null;

  const { name, minWidth, minHeight } = activeBreakpoint;
  const operator = isDesktopFirst(breakpoints) ? '<' : '≥';
  const conditions = [
    minWidth && `Width ${operator} ${minWidth} px`,
    minHeight && `Height ${operator} ${minHeight} px`,
  ].filter(Boolean).join(' and ');

  return (
    <div className="editing-scope" role="status" aria-atomic="true">
      <strong title={name}>Editing {name}</strong>
      <span>{conditions || 'All sizes'} unless overridden</span>
    </div>
  );
};

export default BreakpointIndicator;
