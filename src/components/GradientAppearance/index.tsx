import { useGradientContext } from 'contexts/GradientsContext/context';
import type { ColorSpace, GradientLayer, HueMethod } from 'types/gradient';
import { isPolarSpace } from '../../utils/gradient';

const GradientAppearance = ({ gradient }: { gradient: GradientLayer }) => {
  const { updateGradient } = useGradientContext();
  return <div className="appearance-settings">
    <label className="setting-row"><span>Repeat colors</span><input type="checkbox" checked={gradient.repeating ?? false} onChange={event => updateGradient(gradient.id, { repeating: event.target.checked })} /></label>
    <label className="setting-row"><span>Color space</span><select value={gradient.colorSpace ?? 'default'} onChange={event => updateGradient(gradient.id, { colorSpace: event.target.value as ColorSpace })}>
      <option value="default">Browser default</option><option value="srgb">sRGB</option><option value="srgb-linear">Linear sRGB</option><option value="oklab">Oklab</option><option value="oklch">Oklch</option><option value="hsl">HSL</option><option value="lab">Lab</option><option value="lch">LCH</option>
    </select></label>
    {isPolarSpace(gradient.colorSpace) && <label className="setting-row"><span>Hue direction</span><select value={gradient.hueMethod ?? 'shorter'} onChange={event => updateGradient(gradient.id, { hueMethod: event.target.value as HueMethod })}>
      <option value="shorter">Shorter</option><option value="longer">Longer</option><option value="increasing">Increasing</option><option value="decreasing">Decreasing</option>
    </select></label>}
  </div>;
};
export default GradientAppearance;
