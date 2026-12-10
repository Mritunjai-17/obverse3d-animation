import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';

export function CustomCursor() {
  const manualLabel = useAppStore((s) => s.cursorLabel);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [hoverLabel, setHoverLabel] = useState('');
  const [isHover, setIsHover] = useState(false);
  const [isDown, setIsDown] = useState(false);

  useEffect(() => {
    const hasFine = () => window.matchMedia('(pointer: fine)').matches;

    const onMove = (e: PointerEvent) => {
      if (!hasFine() || e.pointerType === 'touch') return;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = !!target.closest('button, a, summary, .spot-size, .swatch, .size-box');
      setIsHover(btn);

      const curNode = target.closest<HTMLElement>('[data-cur]');
      if (curNode?.dataset.cur) {
        setHoverLabel(curNode.dataset.cur);
      } else if (target.id === 'stage' || target.closest('.layers')) {
        setHoverLabel('Drag');
      } else {
        setHoverLabel('');
      }
    };

    const onDown = (e: PointerEvent) => {
      if (hasFine() && e.pointerType !== 'touch') setIsDown(true);
    };
    const onUp = (e: PointerEvent) => {
      if (hasFine() && e.pointerType !== 'touch') setIsDown(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const label = manualLabel || hoverLabel;

  return (
    <div
      ref={cursorRef}
      className={`cursor${isHover ? ' is-hover' : ''}${isDown ? ' is-down' : ''}${
        label ? ' has-label' : ''
      }`}
    >
      <div className="cur-dot" />
      <div className="cur-pill">{label}</div>
    </div>
  );
}
