import { useEffect, useRef } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { LoaderIntro } from '@/components/motion/LoaderIntro';
import { BagDrawer } from '@/components/ui/BagDrawer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { IndexOverlay } from '@/components/ui/IndexOverlay';
import { QuickViewDrawer } from '@/components/ui/QuickViewDrawer';
import { SearchOverlay } from '@/components/ui/SearchOverlay';
import { ToastPill } from '@/components/ui/ToastPill';
import { useCurrencyAnimation } from '@/hooks/useCurrencyAnimation';
import { DepartmentPage } from '@/pages/DepartmentPage';
import { Home } from '@/pages/Home';
import { useAppStore } from '@/store/useAppStore';

export function App() {
  const view = useAppStore((s) => s.view);
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const syncFromHash = useAppStore((s) => s.syncFromHash);
  const goHome = useAppStore((s) => s.goHome);
  const setCurrentIndex = useAppStore((s) => s.setCurrentIndex);

  const stageApiRef = useRef<((nextIdx: number, dir: number) => void) | null>(null);

  useCurrencyAnimation();

  useEffect(() => {
    const onPop = () => syncFromHash();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useAppStore.getState().activeOverlay) {
        closeOverlays();
      }
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
      window.removeEventListener('keydown', onEsc);
    };
  }, [syncFromHash, closeOverlays]);

  const navigateDelta = (delta: number) => {
    const cur = useAppStore.getState().currentIndex;
    stageApiRef.current?.(cur + delta, delta > 0 ? 1 : -1);
  };

  const navigateTo = (targetIdx: number) => {
    const state = useAppStore.getState();
    if (state.view !== 'home') {
      setCurrentIndex(targetIdx, 1);
      goHome();
      return;
    }
    if (targetIdx === state.currentIndex) return;
    stageApiRef.current?.(targetIdx, targetIdx > state.currentIndex ? 1 : -1);
  };

  return (
    <>
      <Navbar />

      {view === 'home' ? (
        <Home
          stageApiRef={stageApiRef}
          onNavigateDelta={navigateDelta}
          onNavigateTo={navigateTo}
        />
      ) : (
        <DepartmentPage />
      )}

      <div
        className={`scrim${activeOverlay ? ' is-open' : ''}`}
        onClick={closeOverlays}
      />
      <QuickViewDrawer />
      <BagDrawer />
      <SearchOverlay onGoToLook={navigateTo} />
      <IndexOverlay onSelectLook={navigateTo} />
      <ToastPill />
      <CustomCursor />
      <LoaderIntro />
    </>
  );
}

export default App;
