import { useGradientContext } from 'contexts/GradientsContext/context';
import GradientLinear from 'components/GradientLinear';
import GradientRadial from 'components/GradientRadial';
import GradientListStopColors from 'components/GradientListStopColors';
import GradientAppearance from 'components/GradientAppearance';
import TransitionMidpoints from 'components/TransitionMidpoints';
import Icon from 'components/Icon';
import { GradientType } from 'types/gradient';

const GradientFactory = () => {
  const { gradients, selectedGradient: gradient, changeGradientType, removeGradient } = useGradientContext();
  if (!gradient) return (
    <section className="inspector-empty">
      <Icon name="radial" />
      <h2>{gradients.length ? 'Select a layer' : 'Your next great gradient'}</h2>
      <p>{gradients.length ? 'Choose a layer above to edit its position, size, and colors.' : 'Add a layer to start playing with color.'}</p>
    </section>
  );
  return (
    <>
      <section id="gradientSettings" aria-labelledby="gradientHeading">
        <div className="section-heading"><h2 id="gradientHeading">Gradient</h2><button type="button" className="icon-button" aria-label={`Remove ${gradient.name}`} onClick={() => removeGradient(gradient.id)}><Icon name="trash" /></button></div>
        <div className="segment" aria-label="Gradient type">
          <button type="button" aria-pressed={gradient.type === GradientType.LINEAR} onClick={() => changeGradientType(gradient.id, GradientType.LINEAR)}><Icon name="linear" />Linear</button>
          <button type="button" aria-pressed={gradient.type === GradientType.RADIAL} onClick={() => changeGradientType(gradient.id, GradientType.RADIAL)}><Icon name="radial" />Radial</button>
        </div>
        {gradient.type === GradientType.LINEAR ? <GradientLinear key={gradient.id} gradient={gradient} /> : <GradientRadial key={gradient.id} gradient={gradient} />}
        <GradientAppearance gradient={gradient} />
      </section>
      <GradientListStopColors gradientId={gradient.id} stopColors={gradient.stopColors} />
      <TransitionMidpoints gradient={gradient} />
    </>
  );
};

export default GradientFactory;
