import { useEffect, useRef } from 'react';
import { LOOKS, OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

interface HintBarProps {
  onSelectLook: (index: number) => void;
}

export function HintBar({ onSelectLook }: HintBarProps) {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const introDone = useAppStore((s) => s.introDone);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!introDone || !hintRef.current) return;
    hintRef.current.animate(
      [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 850, delay: 250, easing: OUT, fill: 'both' }
    );
  }, [introDone]);

  return (
    <div className="hint" ref={hintRef}>
      <span className="hint-drag">
        <strong>DRAG</strong> TO BROWSE
      </span>
      <div className="dots">
        {LOOKS.map((look, i) => (
          <button
            key={look.id}
            type="button"
            className={`dot-btn${i === currentIndex ? ' is-active' : ''}`}
            data-cur={`0${i + 1}`}
            aria-label={`Look 0${i + 1}`}
            onClick={() => onSelectLook(i)}
          >
            <span />
          </button>
        ))}
      </div>
      <span className="hint-zoom">
        <strong>HOLD</strong> TO ZOOM
      </span>
    </div>
  );
}
