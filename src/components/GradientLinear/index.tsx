import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { gradientToCss } from '../../utils/gradient';
import DraggableInput from 'components/DraggableInput';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { GradientLayer, LinearGradient } from 'types/gradient';

const GradientLinear = ({ gradient }: { gradient: GradientLayer & LinearGradient }) => {
  const { updateGradient, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const unit = gradient.angle.match(/(?:deg|grad|rad|turn)$/)?.[0] || 'deg';
  const dragging = useRef<number | null>(null);
  const degreesPerUnit = { deg: 1, grad: .9, rad: 180 / Math.PI, turn: 360 }[unit]!;
  const degrees = ((parseFloat(gradient.angle) * degreesPerUnit % 360) + 360) % 360;
  const setDegrees = (value: number) => {
    const normalized = ((Math.round(value) % 360) + 360) % 360;
    updateGradient(gradient.id, { angle: Number((normalized / degreesPerUnit).toFixed(6)) + unit });
  };
  const point = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.x - box.width / 2;
    const y = event.clientY - box.y - box.height / 2;
    if (Math.hypot(x, y) < 5) return;
    const angle = Math.atan2(x, -y) * 180 / Math.PI;
    setDegrees(event.shiftKey ? Math.round(angle / 15) * 15 : angle);
  };
  return (
    <div className="linear-settings">
      <DraggableInput label="Angle" value={gradient.angle} onCommit={angle => updateGradient(gradient.id, { angle })}
        normalize={value => /^-?\d+(\.\d+)?(deg|rad|turn|grad)?$/.test(value) ? (/^-?[\d.]+$/.test(value) ? `${value}deg` : value) : null}
        onDragChange={value => updateGradient(gradient.id, { angle: `${unit === 'deg' ? ((value % 360) + 360) % 360 : value}${unit}` })} />
      <button type="button" className="angle-dial" role="slider" aria-label="Gradient angle"
        aria-valuemin={0} aria-valuemax={359} aria-valuenow={Math.round(degrees) % 360}
        aria-valuetext={`${Number(degrees.toFixed(2))} degrees`}
        title="Drag to rotate · Shift snaps to 15° · Arrow keys adjust"
        style={{ '--angle': gradient.angle, backgroundImage: gradientToCss(gradient) } as CSSProperties}
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.preventDefault();
          // Finish an input edit before starting the independent dial gesture.
          if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
          event.currentTarget.focus();
          beginEdit();
          dragging.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={event => { if (dragging.current === event.pointerId) point(event); }}
        onPointerUp={event => {
          if (dragging.current !== event.pointerId) return;
          dragging.current = null;
          endEdit();
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { if (dragging.current !== null) { dragging.current = null; cancelEdit(); } }}
        onLostPointerCapture={() => { if (dragging.current !== null) { dragging.current = null; endEdit(); } }}
        onBlur={() => { if (dragging.current !== null) { dragging.current = null; endEdit(); } }}
        onKeyDown={event => {
          if (event.key === 'Escape' && dragging.current !== null) {
            event.preventDefault();
            const pointer = dragging.current;
            dragging.current = null;
            cancelEdit();
            if (event.currentTarget.hasPointerCapture(pointer)) event.currentTarget.releasePointerCapture(pointer);
            return;
          }
          const direction = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
            : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
          if (direction || event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            setDegrees(event.key === 'Home' ? 0 : event.key === 'End' ? 359 : degrees + direction * (event.shiftKey ? 15 : 1));
          }
        }}>
        <span className="guide" aria-hidden="true" />
        <svg viewBox="0 0 54 54" fill="none" aria-hidden="true">
          <path d="M27 27V12" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="27" cy="27" r="2" fill="currentColor" />
          <circle cx="27" cy="11" r="4" fill="white" stroke="#416545" strokeWidth="1.3" />
        </svg>
      </button>
    </div>
  );
};

export default GradientLinear;
