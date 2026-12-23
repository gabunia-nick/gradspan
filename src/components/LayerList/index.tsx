import { useEffect, useRef, useState } from 'react';
import { DragEndEvent } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useGradientContext } from 'contexts/GradientsContext/context';
import SortableDragAndDrop from 'components/SortableDragAndDrop';
import Icon from 'components/Icon';
import ClearComposition from 'components/ClearComposition';
import { GradientLayer, GradientType } from 'types/gradient';
import { gradientToCss } from '../../utils/gradient';
import { listenForOutsidePointer } from '../../utils/dismiss';

const Layer = ({ gradient }: { gradient: GradientLayer }) => {
  const { selectedGradient, selectGradient, updateGradient } = useGradientContext();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: gradient.id });
  // Fit custom radii to the swatch so even a pinlight is visible.
  const thumbnail = gradient.type === GradientType.RADIAL && gradient.size === 'custom'
    ? { ...gradient, size: 'closest-side', position: '50% 50%' }
    : gradient;
  return (
    <li ref={setNodeRef} className={`layer ${selectedGradient?.id === gradient.id ? 'selected' : ''} ${!gradient.visible ? 'hidden-layer' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined }}>
      <button type="button" className="drag-handle" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move ${gradient.name}`}><Icon name="grip" /></button>
      <button type="button" className="select-layer" aria-pressed={selectedGradient?.id === gradient.id} onClick={() => selectGradient(gradient.id)}>
        <span className="thumbnail" style={{ backgroundImage: gradientToCss(thumbnail) }} />
        <span className="layer-name"><span>{gradient.name}</span><small>{gradient.type === GradientType.LINEAR ? `Linear · ${gradient.angle.replace('deg', '°')}` : `Radial · ${gradient.shape}`}</small></span>
      </button>
      <button type="button" className="icon-button visibility" aria-label={`${gradient.visible ? 'Hide' : 'Show'} ${gradient.name}`} aria-pressed={gradient.visible}
        onClick={() => updateGradient(gradient.id, { visible: !gradient.visible })}><Icon name={gradient.visible ? 'eye' : 'hidden'} /></button>
    </li>
  );
};

const LayersList = () => {
  const { gradients, selectedGradient, addGradient, sortGradients } = useGradientContext();
  const [adding, setAdding] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const container = list.current;
    const selected = container?.querySelector('.selected');
    if (!container || !selected) return;
    const bounds = container.getBoundingClientRect();
    const row = selected.getBoundingClientRect();
    if (row.top < bounds.top) container.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) container.scrollTop += row.bottom - bounds.bottom;
  }, [selectedGradient?.id]);
  useEffect(() => {
    if (!adding) return;
    const dismiss = listenForOutsidePointer([menu.current], () => setAdding(false));
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { setAdding(false); trigger.current?.focus(); }
    };
    document.addEventListener('keydown', escape);
    return () => {
      dismiss();
      document.removeEventListener('keydown', escape);
    };
  }, [adding]);
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) sortGradients(Number(active.id), Number(over.id));
  };
  return (
    <section id="layersList" aria-labelledby="layersHeading">
      <div className="section-heading"><h2 id="layersHeading">Layers</h2><ClearComposition /></div>
      <p className="intro">A little depth goes a long way.</p>
      <SortableDragAndDrop items={gradients} onDragEnd={handleDragEnd}>
        <ol ref={list} aria-label="Gradient layers">{gradients.map(gradient => <Layer key={gradient.id} gradient={gradient} />)}</ol>
      </SortableDragAndDrop>
      <div className="add-layer" ref={menu}>
        <button type="button" className="add-button" ref={trigger} aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" />Add gradient layer</button>
        {adding && <div className="layer-options" aria-label="New gradient type">
          <button type="button" onClick={() => { addGradient(GradientType.LINEAR); setAdding(false); trigger.current?.focus(); }}><Icon name="linear" /><span>Linear gradient<small>Color in a direction</small></span><Icon name="plus" /></button>
          <button type="button" onClick={() => { addGradient(GradientType.RADIAL); setAdding(false); trigger.current?.focus(); }}><Icon name="radial" /><span>Radial gradient<small>Color from a center point</small></span><Icon name="plus" /></button>
        </div>}
      </div>
    </section>
  );
};

export default LayersList;
