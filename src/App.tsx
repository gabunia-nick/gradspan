import GradientContextProvider from 'contexts/GradientsContext';
import Header from 'components/Header';
import { LicenseFooter } from 'components/ProjectLinks';
import LayersList from 'components/LayerList';
import BreakpointIndicator from 'components/BreakpointIndicator';
import GradientFactory from 'components/GradientFactory';
import GradientCanvas from 'components/GradientCanvas';
import './styles/root.scss';
import { useSidebarWheelScroll } from './utils/useSidebarWheelScroll';

const App = () => {
  useSidebarWheelScroll();
  return (
    <GradientContextProvider>
      <Header />
      <main id="builder">
        <section id="inspector" aria-label="Gradient inspector">
          <noscript>Enable JavaScript to edit gradients and export CSS.</noscript>
          <BreakpointIndicator />
          <LayersList />
          <GradientFactory />
          <LicenseFooter />
        </section>
        <GradientCanvas />
      </main>
    </GradientContextProvider>
  );
};

export default App;
