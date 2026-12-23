import { useRef } from 'react';
import DraggableInput from 'components/DraggableInput';
import { useGradientContext } from 'contexts/GradientsContext/context';
import type { GradientLayer } from 'types/gradient';
import { interpolationToCss } from '../../utils/gradient';
import { stopBoundaries } from '../../utils/transitions';

const TransitionMidpoints = ({ gradient }: { gradient: GradientLayer }) => {
  const { updateStopColor, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const dragging = useRef<number | null>(null);
  const canceled = useRef<number | null>(null);
  const stops = gradient.stopColors;
  const bounds = stopBoundaries(stops);
  if (stops.length < 2) return null;
  return <section id="transitionMidpoints" aria-labelledby="midpointHeading">
    <div className="section-heading"><h2 id="midpointHeading">Transition midpoints</h2></div>
    {stops.slice(0, -1).map((stop, index) => {
      const midpoint = stop.midpoint ?? 50;
      const update = (value: number) => updateStopColor(gradient.id, stop.id, { midpoint: Math.max(1, Math.min(99, value)) });
      const collapsed = bounds[index].to === bounds[index + 1].from;
      return <div className="midpoint-row" key={stop.id}>
        <span className="pair-label">{index + 1} → {index + 2}</span>
        <input type="range" className="midpoint-slider" min="1" max="99" step="1" value={midpoint} disabled={collapsed}
          style={{ backgroundImage: `linear-gradient(90deg${interpolationToCss(gradient)}, ${stop.color}, ${midpoint}%, ${stops[index + 1].color})` }}
          aria-label={`Transition ${index + 1} midpoint`} aria-valuetext={`${midpoint}% of the transition`} title={collapsed ? 'These stops have no transition gap.' : 'Drag the diamond to move the transition midpoint'}
          onPointerDown={event => {
            if (document.activeElement instanceof HTMLInputElement && document.activeElement !== event.currentTarget) document.activeElement.blur();
            canceled.current = null; beginEdit(); dragging.current = stop.id;
          }}
          onPointerUp={() => { canceled.current = null; if (dragging.current === stop.id) { dragging.current = null; endEdit(); } }}
          onPointerCancel={() => { if (dragging.current === stop.id) { dragging.current = null; canceled.current = stop.id; cancelEdit(); } }}
          onBlur={() => { if (dragging.current === stop.id) { dragging.current = null; endEdit(); } }}
          onKeyDown={event => { if (event.key.startsWith('Arrow')) canceled.current = null; if (event.key === 'Escape' && dragging.current === stop.id) { event.preventDefault(); dragging.current = null; canceled.current = stop.id; cancelEdit(); } }}
          onChange={event => { if (canceled.current !== stop.id) update(Number(event.target.value)); }} />
        <DraggableInput compact label={`Transition ${index + 1} midpoint value`} value={`${midpoint}%`}
          normalize={value => /^\d+(?:\.\d+)?%?$/.test(value) && parseFloat(value) >= 1 && parseFloat(value) <= 99 ? value : null}
          onCommit={value => update(parseFloat(value))} onDragChange={update} />
      </div>;
    })}
    <p className="help">Drag a diamond to shift the balance between colors. 50% gives an even transition.</p>
  </section>;
};
export default TransitionMidpoints;
