import { protectedStops } from '../../utils/breakpoint';
import { DragEndEvent } from '@dnd-kit/core';
import SortableDragAndDrop from 'components/SortableDragAndDrop';
import StopColor from 'components/StopColor';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { GradientStopColor } from 'types/gradient';
import StopRamp from './StopRamp';

type Props = { gradientId: number; stopColors: (GradientStopColor & { id: number })[] };

const GradientListStopColors = ({ gradientId, stopColors }: Props) => {
  const { sortStopColors, breakpoints, activeBreakpoint } = useGradientContext();
  const locked = protectedStops(breakpoints, activeBreakpoint, gradientId);
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) sortStopColors(gradientId, Number(active.id), Number(over.id));
  };
  return (
    <section id="colorStops" aria-labelledby="stopsHeading">
      <StopRamp key={gradientId} gradientId={gradientId} stops={stopColors} />
      <div className="stop-columns" aria-hidden="true"><span>Color</span><span>From</span><span>To</span></div>
      <SortableDragAndDrop items={stopColors} onDragEnd={handleDragEnd}>
        <ol className="stop-colors" aria-label="Color stops">{stopColors.map((stop, index) => <StopColor key={stop.id} {...stop} gradientId={gradientId} index={index} canRemove={!locked.has(stop.id)} />)}</ol>
      </SortableDragAndDrop>
      <p className="help">Hold Shift while dragging for finer control.<br />Use two positions for a solid color band.</p>
    </section>
  );
};

export default GradientListStopColors;
