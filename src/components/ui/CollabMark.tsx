import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EXIT, LOOKS, OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

export function CollabMark() {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const introDone = useAppStore((s) => s.introDone);
  const [displayedIdx, setDisplayedIdx] = useState(currentIndex);
  const markRef = useRef<HTMLDivElement>(null);
  const prevIdxRef = useRef(currentIndex);
  const animInRef = useRef(false);

  useEffect(() => {
    if (!introDone || !markRef.current) return;
    markRef.current.animate(
      [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 850, delay: 250, easing: OUT, fill: 'both' }
    );
  }, [introDone]);

  useEffect(() => {
    if (currentIndex === prevIdxRef.current || !markRef.current) return;
    prevIdxRef.current = currentIndex;
    markRef.current.animate(
      [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
      { duration: 450, easing: EXIT, fill: 'forwards' }
    );
    const t = setTimeout(() => {
      animInRef.current = true;
      setDisplayedIdx(currentIndex);
    }, 450);
    return () => clearTimeout(t);
  }, [currentIndex]);

  useLayoutEffect(() => {
    if (!animInRef.current || !markRef.current) return;
    animInRef.current = false;
    markRef.current.animate(
      [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 680, easing: OUT, fill: 'both' }
    );
  }, [displayedIdx]);

  const parts = LOOKS[displayedIdx].collab.toUpperCase().split(' × ');

  return (
    <div className="cmark" ref={markRef}>
      {parts[0]}
      <br />×<br />
      {parts[1]}
    </div>
  );
}
