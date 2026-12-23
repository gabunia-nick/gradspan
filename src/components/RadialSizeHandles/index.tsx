import { useRef } from 'react';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { RadialGradientShape, type GradientLayer, type RadialGradient } from 'types/gradient';
import { radialRadii, resizeRadial } from '../../utils/radial';
import { positionPixels, type PositionViewport } from '../../utils/position';

type Props = { gradient: GradientLayer & RadialGradient; view: PositionViewport };
const RadialSizeHandles = ({ gradient, view }: Props) => {
  const { updateGradient, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; axis: 0 | 1; x: number; y: number; scale: number; gradient: Props['gradient']; view: PositionViewport } | null>(null);
  const radii = radialRadii(gradient, view);
  const [x, y] = (gradient.position || '50% 50%').split(' ').map((value, index) => positionPixels(value, index as 0 | 1, view));
  const circle = gradient.shape === RadialGradientShape.CIRCLE;
  const finish = () => { if (drag.current) { drag.current = null; endEdit(); } };
  const cancel = () => { if (drag.current) { drag.current = null; cancelEdit(); } };
  return <div className="radial-size" ref={root}>
    <div className="size-outline" aria-hidden="true"><span style={{ left: `${(x-radii[0])/view.width*100}%`, top: `${(y-radii[1])/view.height*100}%`, width: `${radii[0]*2/view.width*100}%`, height: `${radii[1]*2/view.height*100}%` }} /></div>
    {([0, ...(circle ? [] : [1])] as (0 | 1)[]).map(axis => <button key={axis} type="button" className={`radius-handle ${axis === 0 ? 'horizontal' : 'vertical'}`}
      aria-label={circle ? 'Resize radius' : axis === 0 ? 'Resize horizontal radius' : 'Resize vertical radius'}
      aria-description="Drag to resize. Arrow keys adjust one pixel, or ten with Shift. Escape cancels a drag."
      title={circle ? 'Drag to resize radius' : axis === 0 ? 'Drag to resize horizontal radius' : 'Drag to resize vertical radius'}
      style={{ left: `${Math.max(0,Math.min(view.width,x+(axis===0?radii[0]:0)))/view.width*100}%`, top: `${Math.max(0,Math.min(view.height,y+(axis===1?radii[1]:0)))/view.height*100}%` }}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        event.currentTarget.focus(); beginEdit();
        drag.current = { pointer: event.pointerId, axis, x: event.clientX, y: event.clientY, scale: (root.current?.getBoundingClientRect().width ?? view.width) / view.width, gradient, view };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.pointer !== event.pointerId) return;
        const delta = (start.axis === 0 ? event.clientX-start.x : event.clientY-start.y) / start.scale;
        if (delta) updateGradient(gradient.id, resizeRadial(start.gradient, start.axis, delta, start.view));
      }}
      onPointerUp={event => { finish(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
      onPointerCancel={cancel} onLostPointerCapture={finish} onBlur={finish}
      onKeyDown={event => {
        if (event.key === 'Escape' && drag.current) {
          event.preventDefault(); const pointer = drag.current.pointer; cancel();
          if (event.currentTarget.hasPointerCapture(pointer)) event.currentTarget.releasePointerCapture(pointer);
          return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey) { finish(); return; }
        const direction = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (direction) { event.preventDefault(); if (!drag.current) updateGradient(gradient.id, resizeRadial(gradient, axis, direction * (event.shiftKey ? 10 : 1), view)); }
      }} />)}
  </div>;
};
export default RadialSizeHandles;
