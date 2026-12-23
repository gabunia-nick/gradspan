import { useEffect, useReducer, useRef } from 'react';
import { GradientType, RadialGradientShape } from 'types/gradient';
import { GradientContext } from './context';
import { historyReducer, initialHistory } from './reducer';
import { breakpointAtSize, breakpointRegions, resolveGradientsAtSize, resolveGradients } from '../../utils/breakpoint';
import { resolveSizingAtSize } from '../../utils/sizing';
import { responsiveStylesheet } from '../../utils/gradient';

const firstFreeId = 1 + Math.max(...resolveGradients(initialHistory.present.breakpoints, 'base')
  .flatMap(layer => [layer.id, ...layer.stopColors.map(stop => stop.id)]));

const GradientContextProvider = ({ children }: { children: React.ReactNode }) => {
  const [history, dispatch] = useReducer(historyReducer, initialHistory);
  const dragging = useRef(false);
  useEffect(() => {
    const finish = () => {
      if (!dragging.current) return;
      dragging.current = false;
      dispatch({ type: 'end-edit' });
    };
    // Close any unfinished drag before the next interaction.
    window.addEventListener('pointerdown', finish, true);
    window.addEventListener('keydown', finish, true);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('blur', finish);
    return () => {
      window.removeEventListener('pointerdown', finish, true);
      window.removeEventListener('keydown', finish, true);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', finish);
    };
  }, []);
  const nextId = useRef(firstFreeId);
  const { breakpoints, selectedId, previewWidth, previewHeight } = history.present;
  const activeBreakpoint = breakpointAtSize(breakpoints,previewWidth,previewHeight);
  const gradients = resolveGradientsAtSize(breakpoints,previewWidth,previewHeight);

  return (
    <GradientContext.Provider value={{
      gradients,
      canClearComposition: breakpointRegions(breakpoints).some(region => resolveGradientsAtSize(breakpoints,region.minWidth,region.minHeight).length > 0),
      setDesktopFirst: desktop => dispatch({ type: 'set-direction', desktop }),
      newComposition: () => dispatch({ type: 'new-composition' }),
      clearComposition: () => dispatch({ type: 'clear-composition' }),
      breakpoints,
      activeBreakpoint,
      previewWidth,
      previewHeight,
      responsiveCss: responsiveStylesheet(breakpoints),
      sizing: resolveSizingAtSize(breakpoints,previewWidth,previewHeight),
      updateSizing: changes => dispatch({ type: 'size-composition', changes }),
      setPreviewWidth: width => dispatch({ type: 'resize-preview', width }),
      setPreviewHeight: height => dispatch({ type: 'resize-height', height }),
      selectBreakpoint: id => dispatch({ type: 'select-breakpoint', id }),
      addBreakpoint: definition => dispatch({ type: 'add-breakpoint', id: `bp-${nextId.current++}`, definition }),
      updateBreakpoint: (id, definition) => dispatch({ type: 'update-breakpoint', id, definition }),
      removeBreakpoint: id => dispatch({ type: 'remove-breakpoint', id }),
      selectedGradient: gradients.find(gradient => gradient.id === selectedId),
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      selectGradient: id => dispatch({ type: 'select', id }),
      updateGradient: (id, changes) => dispatch({ type: 'change', id, changes }),
      changeGradientType: (id, gradientType) => dispatch({ type: 'convert', id, gradientType }),
      removeGradient: id => dispatch({ type: 'remove', id }),
      addGradient: type => {
        const id = nextId.current++;
        const common = {
          id, name: `${type === GradientType.LINEAR ? 'Linear' : 'Radial'} gradient`, visible: true,
          stopColors: [
            { id: nextId.current++, color: '#668cde' as const, size: ['0%', '0%'] as [string, string] },
            { id: nextId.current++, color: '#d5ff78' as const, size: ['100%', '100%'] as [string, string] },
          ],
        };
        dispatch({ type: 'add', gradient: type === GradientType.LINEAR
          ? { ...common, type, angle: '135deg' }
          : { ...common, type, shape: RadialGradientShape.ELLIPSE, size: '', position: '50% 50%' },
        });
      },
      addStopColor: id => dispatch({ type: 'add-stop', id, stop: {
        id: nextId.current++, color: '#ffffff', size: ['100%', '100%'],
      } }),
      removeStopColor: (id, stopId) => dispatch({ type: 'remove-stop', id, stopId }),
      updateStopColor: (id, stopId, changes) => dispatch({ type: 'change-stop', id, stopId, changes }),
      sortGradients: (activeId, overId) => dispatch({ type: 'sort', activeId, overId }),
      sortStopColors: (id, activeId, overId) => dispatch({ type: 'sort-stops', id, activeId, overId }),
      beginEdit: () => dispatch({ type: 'begin-edit' }),
      beginDrag: () => {
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        dragging.current = true;
        dispatch({ type: 'begin-edit' });
      },
      endEdit: () => dispatch({ type: 'end-edit' }),
      cancelEdit: () => dispatch({ type: 'cancel-edit' }),
      undo: () => dispatch({ type: 'undo' }),
      redo: () => dispatch({ type: 'redo' }),
    }}>
      {children}
    </GradientContext.Provider>
  );
};

export default GradientContextProvider;
