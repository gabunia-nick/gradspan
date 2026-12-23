import DraggableInput from 'components/DraggableInput';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { GradientLayer, RadialGradient, RadialGradientShape } from 'types/gradient';

const GradientRadial = ({ gradient }: { gradient: GradientLayer & RadialGradient }) => {
  const { updateGradient } = useGradientContext();
  const [x = '50%', y = '50%'] = (gradient.position || '50% 50%').split(' ');
  const position = (axis: 0 | 1, value: string) => updateGradient(gradient.id, { position: axis === 0 ? `${value} ${y}` : `${x} ${value}` });
  const offset = (axis: 0 | 1, value: number) => position(axis, `${value}${(axis === 0 ? x : y).match(/(?:%|px|em|rem|vw|vh)$/)?.[0] || '%'}`);
  const normalize = (value: string) => /^-?\d+(\.\d+)?(%|px|em|rem|vw|vh)?$/.test(value)
    ? (/^-?[\d.]+$/.test(value) ? `${value}%` : value) : null;
  const custom = gradient.size === 'custom';
  const circle = gradient.shape === RadialGradientShape.CIRCLE;
  const radiusControl = (field: 'radius' | 'radiusX' | 'radiusY', label: string, fallback: string) => {
    const value = gradient[field] ?? fallback;
    const unit = value.match(/(?:%|px|em|rem|vw|vh)$/)?.[0] ?? 'px';
    return <DraggableInput compact label={label} value={value}
      normalize={input => /^(?:\d+(?:\.\d+)?)(?:px|em|rem|vw|vh|%)?$/.test(input) && (!circle || !input.endsWith('%')) ? (/^[\d.]+$/.test(input) ? input + 'px' : input) : null}
      onCommit={next => updateGradient(gradient.id, { [field]: next })}
      onDragChange={next => updateGradient(gradient.id, { [field]: Math.max(0, next) + unit })} />;
  };
  return (
    <div className="radial-settings">
      <label className="setting-row"><span>Shape</span><select value={gradient.shape} onChange={event => updateGradient(gradient.id, { shape: event.target.value as RadialGradientShape })}>
        <option value={RadialGradientShape.ELLIPSE}>Ellipse</option><option value={RadialGradientShape.CIRCLE}>Circle</option>
      </select></label>
      <label className="setting-row"><span>Size</span><select value={gradient.size || 'farthest-corner'} onChange={event => updateGradient(gradient.id, { size: event.target.value })}>
        <option value="closest-side">Closest side</option><option value="farthest-side">Farthest side</option><option value="closest-corner">Closest corner</option><option value="farthest-corner">Farthest corner</option><option value="custom">Custom radii</option>
      </select></label>
      {custom && (circle ? radiusControl('radius', 'Radius', '200px') : <div className="radius-fields">
        {radiusControl('radiusX', 'Horizontal radius', '50%')}
        {radiusControl('radiusY', 'Vertical radius', '50%')}
      </div>)}
      <div className="setting-row"><span>Position</span><div className="position-fields">
        <DraggableInput compact label="X" value={x} normalize={normalize} onCommit={value => position(0, value)} onDragChange={value => offset(0, value)} />
        <DraggableInput compact label="Y" value={y} normalize={normalize} onCommit={value => position(1, value)} onDragChange={value => offset(1, value)} />
      </div></div>
    </div>
  );
};

export default GradientRadial;
