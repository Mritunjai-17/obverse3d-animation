import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EASE, EXIT, LOOKS, OUT } from '@/constants/config';
import { useViewportSize } from '@/hooks/useViewportSize';
import { useAppStore } from '@/store/useAppStore';

interface WordmarkProps {
  wrapRef: React.RefObject<HTMLDivElement | null>;
  slideDir: number;
}

export function Wordmark({ wrapRef, slideDir }: WordmarkProps) {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const isFullscreen = useAppStore((s) => s.isFullscreen);
  const introDone = useAppStore((s) => s.introDone);
  const { vw } = useViewportSize();

  const wordRef = useRef<HTMLDivElement>(null);
  const [renderedText, setRenderedText] = useState(
    LOOKS[currentIndex].collab.toUpperCase()
  );
  const prevIndexRef = useRef(currentIndex);
  const animPhaseRef = useRef<'idle' | 'in'>('idle');

  const fitWordmark = () => {
    const el = wordRef.current;
    if (!el) return;
    el.style.fontSize = '';
    const maxW = window.innerWidth * (useAppStore.getState().isFullscreen ? 1.25 : 0.94);
    const w = el.getBoundingClientRect().width;
    if (w > maxW && w > 0) {
      const base = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = `${base * (maxW / w)}px`;
    }
  };

  useLayoutEffect(() => {
    fitWordmark();
  }, [renderedText, isFullscreen, vw]);

  // Intro roll-up
  useEffect(() => {
    if (!introDone || !wordRef.current) return;
    const chars = wordRef.current.querySelectorAll<HTMLElement>('.ch > i');
    chars.forEach((el, i) => {
      el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
        duration: 900,
        delay: i * 40,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [introDone]);

  // Slide change roll-out -> swap -> roll-in
  useEffect(() => {
    if (currentIndex === prevIndexRef.current) return;
    prevIndexRef.current = currentIndex;
    const el = wordRef.current;
    if (!el) return;

    const dir = slideDir || 1;
    const outDist = dir > 0 ? '-105%' : '105%';
    const oldChars = el.querySelectorAll<HTMLElement>('.ch > i');
    oldChars.forEach((c, i) => {
      c.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${outDist})` }], {
        duration: 520,
        delay: i * 18,
        easing: EXIT,
        fill: 'forwards',
      });
    });

    const timer = setTimeout(() => {
      animPhaseRef.current = 'in';
      setRenderedText(LOOKS[currentIndex].collab.toUpperCase());
    }, 420);

    return () => clearTimeout(timer);
  }, [currentIndex, slideDir]);

  useLayoutEffect(() => {
    if (animPhaseRef.current !== 'in' || !wordRef.current) return;
    animPhaseRef.current = 'idle';
    const dir = slideDir || 1;
    const inDist = dir > 0 ? '105%' : '-105%';
    const chars = wordRef.current.querySelectorAll<HTMLElement>('.ch > i');
    chars.forEach((el, i) => {
      el.animate([{ transform: `translateY(${inDist})` }, { transform: 'translateY(0)' }], {
        duration: 900,
        delay: i * 28,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [renderedText, slideDir]);

  return (
    <div className="wordmark-wrap" ref={wrapRef}>
      <div className="wordmark" ref={wordRef}>
        {[...renderedText].map((ch, i) => (
          <span key={`${renderedText}-${i}`} className={ch === '×' ? 'ch mul' : 'ch'}>
            <i>{ch === ' ' ? '\u00A0' : ch}</i>
          </span>
        ))}
      </div>
    </div>
  );
}

export function getEaseToken() {
  return EASE;
}
