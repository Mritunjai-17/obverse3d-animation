import { useRef } from 'react';
import { LookbookStage } from '@/canvas/scenes/LookbookStage';
import { Navbar } from '@/components/layout/Navbar';
import { LoaderIntro } from '@/components/motion/LoaderIntro';
import { CollectionsSection } from '@/components/sections/CollectionsSection';
import { EditorialStorySection } from '@/components/sections/EditorialStorySection';
import { FooterSection } from '@/components/sections/FooterSection';
import { ProductCatalogSection } from '@/components/sections/ProductCatalogSection';
import { Arrows } from '@/components/ui/Arrows';
import { BagDrawer } from '@/components/ui/BagDrawer';
import { CollabMark } from '@/components/ui/CollabMark';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { HintBar } from '@/components/ui/HintBar';
import { IndexOverlay } from '@/components/ui/IndexOverlay';
import { LookInfo } from '@/components/ui/LookInfo';
import { QuickViewDrawer } from '@/components/ui/QuickViewDrawer';
import { SearchOverlay } from '@/components/ui/SearchOverlay';
import { SlideCounter } from '@/components/ui/SlideCounter';
import { ToastPill } from '@/components/ui/ToastPill';
import { useCurrencyAnimation } from '@/hooks/useCurrencyAnimation';
import { useAppStore } from '@/store/useAppStore';

export function Home() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const stageApiRef = useRef<((nextIdx: number, dir: number) => void) | null>(null);

  useCurrencyAnimation();

  const navigateDelta = (delta: number) => {
    const cur = useAppStore.getState().currentIndex;
    stageApiRef.current?.(cur + delta, delta > 0 ? 1 : -1);
  };

  const navigateTo = (targetIdx: number) => {
    const cur = useAppStore.getState().currentIndex;
    if (targetIdx === cur) return;
    stageApiRef.current?.(targetIdx, targetIdx > cur ? 1 : -1);
  };

  return (
    <>
      <LookbookStage stageApiRef={stageApiRef}>
        <Navbar />
        <SlideCounter />
        <Arrows onNavigate={navigateDelta} />
        <LookInfo />
        <CollabMark />
        <HintBar onSelectLook={navigateTo} />
      </LookbookStage>

      <main className="home-sections">
        <CollectionsSection onSelectLook={navigateTo} />
        <ProductCatalogSection />
        <EditorialStorySection />
        <FooterSection />
      </main>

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
