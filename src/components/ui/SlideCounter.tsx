import { useEffect, useRef } from 'react';
import { EASE, LOOKS, OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SlideCounter() {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const introDone = useAppStore((s) => s.introDone);

  const reel0Ref = useRef<HTMLSpanElement>(null);
  const reel1Ref = useRef<HTMLSpanElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prevIndexRef = useRef(currentIndex);
  const initStr = String(currentIndex + 1).padStart(2, '0');
  const initD0 = Number(initStr[0]);
  const initD1 = Number(initStr[1]);

  // Intro animation
  useEffect(() => {
    if (!introDone) return;
    const r0 = reel0Ref.current;
    const r1 = reel1Ref.current;
    const tr = trackRef.current;

    if (r0) {
      const a = r0.animate(
        [{ transform: 'translateY(1em)' }, { transform: `translateY(${-initD0}em)` }],
        { duration: 1000, easing: EASE, fill: 'both' }
      );
      a.onfinish = () => {
        r0.style.transform = `translateY(${-initD0}em)`;
        a.cancel();
      };
    }
    if (r1) {
      const a = r1.animate(
        [{ transform: 'translateY(1em)' }, { transform: `translateY(${-initD1}em)` }],
        { duration: 1100, delay: 70, easing: EASE, fill: 'both' }
      );
      a.onfinish = () => {
        r1.style.transform = `translateY(${-initD1}em)`;
        a.cancel();
      };
    }
    tr?.animate(
      [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: 850, delay: 250, easing: OUT, fill: 'both' }
    );
  }, [introDone]);

  // Slide change animation
  useEffect(() => {
    if (currentIndex === prevIndexRef.current) return;
    prevIndexRef.current = currentIndex;

    const s = String(currentIndex + 1).padStart(2, '0');
    const digits: [HTMLSpanElement | null, number, number][] = [
      [reel0Ref.current, Number(s[0]), 0],
      [reel1Ref.current, Number(s[1]), 70],
    ];

    digits.forEach(([col, digit, delay]) => {
      if (!col) return;
      const target = `translateY(${-digit}em)`;
      const from = getComputedStyle(col).transform;
      col.getAnimations().forEach((a) => a.cancel());
      const anim = col.animate([{ transform: from }, { transform: target }], {
        duration: 1000,
        delay,
        easing: EASE,
        fill: 'forwards',
      });
      anim.onfinish = () => {
        col.style.transform = target;
        anim.cancel();
      };
    });
  }, [currentIndex]);

  return (
    <div className="counter-wrap">
      <div className="counter">
        <div className="reels">
          <span className="reel">
            <span className="reel-col" ref={reel0Ref} style={{ transform: `translateY(${-initD0}em)` }}>
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
          <span className="reel">
            <span className="reel-col" ref={reel1Ref} style={{ transform: `translateY(${-initD1}em)` }}>
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        </div>
        <span className="counter-total">/0{LOOKS.length}</span>
      </div>
      <div className="progress-track" ref={trackRef}>
        <div
          className="progress-fill"
          style={{ transform: `scaleX(${(currentIndex + 1) / LOOKS.length})` }}
        />
      </div>
    </div>
  );
}
