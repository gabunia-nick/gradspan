import { useState } from 'react';
import { HexAlphaColorPicker } from 'react-colorful';
import { useGradientContext } from 'contexts/GradientsContext/context';
import { hsl, opacity, rgb, withHsl, withOpacity, withRgb, type Channels, type Hex } from '../../utils/color';

type FieldProps = {
  label: string;
  value: string;
  unit?: string;
  max?: number;
  onValue: (input: string) => void;
};

const Field = ({ label, value, unit, max, onValue }: FieldProps) => {
  const { beginEdit, endEdit, cancelEdit } = useGradientContext();
  const [draft, setDraft] = useState<string | null>(null);
  const valid = (text: string) => max === undefined
    ? /^#?(?:[a-f\d]{6}|[a-f\d]{8})$/i.test(text)
    : /^\d+(?:\.\d+)?$/.test(text) && Number(text) <= max && (max !== 255 || Number.isInteger(Number(text)));

  return (
    <label>
      {label}
      <span>
        <input aria-label={label} spellCheck={false} value={draft ?? value}
          inputMode={max === undefined ? 'text' : 'decimal'}
          aria-invalid={draft !== null && !valid(draft)}
          onFocus={event => { beginEdit(); event.target.select(); }}
          onChange={event => {
            const text = event.target.value;
            setDraft(text);
            if (valid(text)) onValue(text);
          }}
          onBlur={() => {
            if (draft !== null && !valid(draft)) cancelEdit();
            else endEdit();
            setDraft(null);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              cancelEdit();
              event.currentTarget.blur();
            }
            if (event.key === 'Enter') event.currentTarget.blur();
            if (max !== undefined && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
              event.preventDefault();
              const step = (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1);
              const next = String(Math.max(0, Math.min(max, Number(value) + step)));
              setDraft(next);
              onValue(next);
            }
          }} />
        {unit}
      </span>
    </label>
  );
};

type Props = { color: Hex; onChange: (color: Hex) => void };

const ColorPicker = ({ color, onChange }: Props) => {
  const { beginDrag, endEdit } = useGradientContext();
  const [mode, setMode] = useState('HEX');
  // Keep the chosen hue when saturation is zero, and avoid rounding between channel edits.
  const [authored, setAuthored] = useState<{ base: string; values: Channels }>();
  const channels = mode === 'RGB' ? rgb(color)
    : authored?.base === color.slice(0, 7) ? authored.values : hsl(color);
  const labels = mode === 'RGB' ? ['Red', 'Green', 'Blue'] : ['Hue', 'Saturation', 'Lightness'];

  return (
    <>
      <HexAlphaColorPicker color={color} onPointerDownCapture={beginDrag} onChangeEnd={endEdit}
        onChange={next => onChange(`#${next.slice(1)}`)} />
      <div className="color-formats">
        <span className="color-swatch" aria-hidden="true"><span style={{ backgroundColor: color }} /></span>
        <div role="group" aria-label="Color format">
          {['HEX', 'RGB', 'HSL'].map(format =>
            <button type="button" key={format} aria-pressed={mode === format} onClick={() => setMode(format)}>{format}</button>
          )}
        </div>
      </div>
      <div className="color-fields">
        {mode === 'HEX' ? (
          <Field label="HEX" value={color.toUpperCase()} onValue={input => {
            const digits = input.replace(/^#/, '');
            onChange(`#${digits}${digits.length === 6 ? color.slice(7) : ''}`);
          }} />
        ) : labels.map((label, index) =>
          <Field key={label} label={label} value={String(Number(channels[index].toFixed(1)))}
            max={mode === 'RGB' ? 255 : index ? 100 : 360}
            unit={mode === 'RGB' ? '' : index ? '%' : '°'}
            onValue={input => {
              const values: Channels = [...channels];
              values[index] = Number(input);
              if (mode === 'RGB') onChange(withRgb(color, values));
              else {
                const next = withHsl(color, values);
                setAuthored({ base: next.slice(0, 7), values });
                onChange(next);
              }
            }} />
        )}
        <Field label="Opacity" value={String(opacity(color))} max={100} unit="%"
          onValue={input => onChange(withOpacity(color, Number(input)))} />
      </div>
    </>
  );
};

export default ColorPicker;
