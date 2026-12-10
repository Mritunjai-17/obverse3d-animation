import { useEffect, useRef } from 'react';
import { OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

interface ArrowsProps {
  onNavigate: (delta: number) => void;
}

export function Arrows({ onNavigate }: ArrowsProps) {
  const introDone = useAppStore((s) => s.introDone);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!introDone) return;
    [prevRef.current, nextRef.current].forEach((el) => {
      el?.animate(
        [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
        { duration: 850, delay: 250, easing: OUT, fill: 'both' }
      );
    });
  }, [introDone]);

  return (
    <>
      <button
        ref={prevRef}
        type="button"
        className="arrow arrow-prev"
        data-cur="Prev"
        aria-label="Previous look"
        onClick={() => onNavigate(-1)}
      >
        <svg width="7" height="10" viewBox="0 0 7 10" fill="currentColor">
          <path d="M7 0L0 5l7 5V0z" />
        </svg>
      </button>
      <button
        ref={nextRef}
        type="button"
        className="arrow arrow-next"
        data-cur="Next"
        aria-label="Next look"
        onClick={() => onNavigate(1)}
      >
        <svg width="7" height="10" viewBox="0 0 7 10" fill="currentColor">
          <path d="M0 0l7 5-7 5V0z" />
        </svg>
      </button>
    </>
  );
}
