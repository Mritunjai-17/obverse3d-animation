import { LookbookStage } from '@/canvas/scenes/LookbookStage';
import { CollectionsSection } from '@/components/sections/CollectionsSection';
import { DepartmentShowcaseSection } from '@/components/sections/DepartmentShowcaseSection';
import { EditorialStorySection } from '@/components/sections/EditorialStorySection';
import { FooterSection } from '@/components/sections/FooterSection';
import { Arrows } from '@/components/ui/Arrows';
import { CollabMark } from '@/components/ui/CollabMark';
import { HintBar } from '@/components/ui/HintBar';
import { LookInfo } from '@/components/ui/LookInfo';
import { SlideCounter } from '@/components/ui/SlideCounter';
import { useAppStore } from '@/store/useAppStore';

interface HomeProps {
  stageApiRef: React.MutableRefObject<((nextIdx: number, dir: number) => void) | null>;
  onNavigateDelta: (delta: number) => void;
  onNavigateTo: (targetIdx: number) => void;
}

export function Home({
  stageApiRef,
  onNavigateDelta,
  onNavigateTo,
}: HomeProps) {
  const view = useAppStore((s) => s.view);
  if (view !== 'home') return null;

  return (
    <>
      <LookbookStage stageApiRef={stageApiRef}>
        <SlideCounter />
        <Arrows onNavigate={onNavigateDelta} />
        <LookInfo />
        <CollabMark />
        <HintBar onSelectLook={onNavigateTo} />
      </LookbookStage>

      <main className="home-sections">
        <CollectionsSection onSelectLook={onNavigateTo} />
        <DepartmentShowcaseSection />
        <EditorialStorySection />
        <FooterSection />
      </main>
    </>
  );
}
