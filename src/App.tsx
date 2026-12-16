import { Suspense, lazy, useEffect, useRef } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { LoaderIntro } from '@/components/motion/LoaderIntro';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { QuickViewDrawer } from '@/components/ui/QuickViewDrawer';
import { ToastPill } from '@/components/ui/ToastPill';
import { useCurrencyAnimation } from '@/hooks/useCurrencyAnimation';
import { Home } from '@/pages/Home';
import { useAppStore } from '@/store/useAppStore';

const DepartmentPage = lazy(() =>
  import('@/pages/DepartmentPage').then((m) => ({ default: m.DepartmentPage })),
);
const BagDrawer = lazy(() =>
  import('@/components/ui/BagDrawer').then((m) => ({ default: m.BagDrawer })),
);
const AccountDrawer = lazy(() =>
  import('@/components/ui/AccountDrawer').then((m) => ({ default: m.AccountDrawer })),
);
const StyleMatchDrawer = lazy(() =>
  import('@/components/ui/StyleMatchDrawer').then((m) => ({ default: m.StyleMatchDrawer })),
);
const SearchOverlay = lazy(() =>
  import('@/components/ui/SearchOverlay').then((m) => ({ default: m.SearchOverlay })),
);
const IndexOverlay = lazy(() =>
  import('@/components/ui/IndexOverlay').then((m) => ({ default: m.IndexOverlay })),
);
const SizeGuideModal = lazy(() =>
  import('@/components/ui/SizeGuideModal').then((m) => ({ default: m.SizeGuideModal })),
);

export function App() {
  const view = useAppStore((s) => s.view);
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const syncFromHash = useAppStore((s) => s.syncFromHash);
  const initBackend = useAppStore((s) => s.initBackend);
  const goHome = useAppStore((s) => s.goHome);
  const setCurrentIndex = useAppStore((s) => s.setCurrentIndex);

  const stageApiRef = useRef<((nextIdx: number, dir: number) => void) | null>(null);

  useCurrencyAnimation();

  useEffect(() => {
    void initBackend();
    if (window.location.hash) {
      syncFromHash();
    }
    const onPop = () => syncFromHash();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const state = useAppStore.getState();
      if (state.sizeGuideOpen) {
        state.setSizeGuideOpen(false);
        return;
      }
      if (state.activeOverlay) {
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
        <Suspense fallback={null}>
          <DepartmentPage />
        </Suspense>
      )}

      <div
        className={`scrim${activeOverlay ? ' is-open' : ''}`}
        onClick={closeOverlays}
      />
      <QuickViewDrawer />
      <Suspense fallback={null}>
        <BagDrawer />
        <AccountDrawer />
        <StyleMatchDrawer />
        <SearchOverlay onGoToLook={navigateTo} />
        <IndexOverlay onSelectLook={navigateTo} />
        <SizeGuideModal />
      </Suspense>
      <ToastPill />
      <CustomCursor />
      <LoaderIntro />
    </>
  );
}

export default App;
