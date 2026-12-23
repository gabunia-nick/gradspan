import { useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/Icon';
import { useGradientContext } from 'contexts/GradientsContext/context';
import type { GradientStopColor } from 'types/gradient';
import { colorStopsToCss, interpolationToCss } from '../../utils/gradient';
import { handleRows, offsetStop, stopRamp, type RampUnits } from '../../utils/stopRamp';

type Props = { gradientId: number; stops: (GradientStopColor & { id: number })[] };
type Drag = {
  id: number;
  pointer: number;
  size: GradientStopColor['size'];
  value: number;
  unitsPerPixel: number;
  range: { min: number; max: number };
  rows: number[];
};

const StopRamp = ({ gradientId, stops }: Props) => {
  const { selectedGradient, addStopColor, updateStopColor, beginEdit, endEdit, cancelEdit } = useGradientContext();
  const [highlight, setHighlight] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const motion = useRef({ x: 0, delta: 0 });
  const [units, setUnits] = useState<RampUnits>({ '%': 100, px: 1, em: 1, rem: 1, vw: 1, vh: 1 });
  const [drag, setDrag] = useState<Drag | null>(null);
  useLayoutEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => {
      const px = element.getBoundingClientRect().width;
      if (!px) return;
      setUnits({
        '%': 100, px,
        em: px / parseFloat(getComputedStyle(element).fontSize),
        rem: px / parseFloat(getComputedStyle(document.documentElement).fontSize),
        vw: px * 100 / window.innerWidth, vh: px * 100 / window.innerHeight,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  // Keep the scale and the grabbed row stable until the pointer is released.
  const { range, handles, cssStops } = stopRamp(stops, units, drag?.range);
  const rows = drag?.rows ?? handleRows(handles.map(handle => handle.percent * units.px / 100));
  const current = stops.findIndex(stop => stop.id === (drag?.id ?? highlight));
  const image = `${selectedGradient?.repeating ? 'repeating-' : ''}linear-gradient(90deg${selectedGradient ? interpolationToCss(selectedGradient) : ''}, ${colorStopsToCss(cssStops)})`;
  const finish = (cancel: boolean) => {
    setDrag(null);
    if (cancel) cancelEdit();
    else endEdit();
  };

  return (
    <>
      <div className="section-heading">
        <h2 id="stopsHeading">Color stops</h2>
        {current >= 0 && <span className="stop-value">Stop {current + 1} · {handles[current].value}{handles[current].unit}</span>}
        <button className="icon-button" type="button" aria-label="Add color stop" onClick={() => addStopColor(gradientId)}><Icon name="plus" /></button>
      </div>
      <div className="stop-ramp" ref={track} style={{
        backgroundImage: image,
        marginTop: 26 - Math.min(0, ...rows) * 26,
        marginBottom: 26 + Math.max(0, ...rows) * 26,
      }}>
        {handles.map(({ percent, value, unit, min, max }, index) => {
          const { id, size, color } = stops[index];
          const offset = rows[index] * 26;
          const active = drag?.id === id;
          const fineStep = unit === '%' || unit === 'px' ? 0.01 : 0.001;
          return (
            <div key={id} role="slider" tabIndex={0} className="stop-handle"
              aria-label={`Stop ${index + 1} position`} aria-valuetext={value + unit}
              aria-valuenow={value} aria-valuemin={Math.min(min, value)} aria-valuemax={Math.max(max, value)}
              data-dragging={active}
              style={{ left: `${Math.max(0, Math.min(100, percent))}%`, top: 6 + offset }}
              onPointerEnter={() => setHighlight(id)}
              onPointerLeave={() => setHighlight(null)}
              onFocus={() => setHighlight(id)}
              onPointerDown={event => {
                if (drag || event.button !== 0 || !event.isPrimary) return;
                event.preventDefault();
                event.currentTarget.focus({ preventScroll: true });
                event.currentTarget.setPointerCapture(event.pointerId);
                beginEdit();
                motion.current = { x: event.clientX, delta: 0 };
                setDrag({ id, pointer: event.pointerId, size, value, range, rows, unitsPerPixel: (max - min) / units.px });
              }}
              onPointerMove={event => {
                if (!active || event.pointerId !== drag.pointer) return;
                // Shift changes the sensitivity of subsequent movement only.
                const distance = event.clientX - motion.current.x;
                motion.current.x = event.clientX;
                motion.current.delta += distance * (event.shiftKey ? fineStep : drag.unitsPerPixel);
                const delta = Math.round(motion.current.delta / fineStep) * fineStep;
                const next = offsetStop(drag.size, drag.value, delta);
                if (next[0] !== size[0] || next[1] !== size[1]) updateStopColor(gradientId, id, { size: next });
              }}
              onPointerUp={event => { if (active && event.pointerId === drag.pointer) finish(false); }}
              onPointerCancel={() => { if (active) finish(true); }}
              onLostPointerCapture={() => { if (active) finish(false); }}
              onBlur={() => { setHighlight(null); if (active) finish(false); }}
              onKeyDown={event => {
                if (event.key === 'Escape' && active) {
                  event.preventDefault();
                  finish(true);
                  return;
                }
                if (drag || event.ctrlKey || event.metaKey || event.altKey) return;
                const step = event.shiftKey ? fineStep : unit === '%' || unit === 'px' ? 1 : 0.01;
                const deltas: Record<string, number> = {
                  ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step,
                  Home: min - value, End: max - value,
                };
                if (!(event.key in deltas)) return;
                event.preventDefault();
                updateStopColor(gradientId, id, { size: offsetStop(size, value, deltas[event.key]) });
              }}>
              {offset !== 0 && <span className="stop-stem" style={{ height: Math.abs(offset), top: 12 - Math.max(0, offset) }} />}
              <span className="stop-dot"><span style={{ backgroundColor: color }} /></span>
            </div>
          );
        })}
      </div>
    </>
  );
};

export default StopRamp;
