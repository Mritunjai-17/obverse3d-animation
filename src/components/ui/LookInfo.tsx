import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EXIT, LOOKS, OUT } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice, getLookTotal } from '@/utils/format';

export function LookInfo() {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const slideDir = useAppStore((s) => s.slideDir);
  const currency = useAppStore((s) => s.currency);
  const introDone = useAppStore((s) => s.introDone);
  const addToBag = useAppStore((s) => s.addToBag);

  const [displayedIdx, setDisplayedIdx] = useState(currentIndex);
  const prevIdxRef = useRef(currentIndex);
  const animInRef = useRef(false);

  const line0Ref = useRef<HTMLSpanElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const line4Ref = useRef<HTMLDivElement>(null);

  const getLines = () =>
    [line0Ref.current, line1Ref.current, line2Ref.current, line3Ref.current, line4Ref.current].filter(
      Boolean
    ) as HTMLElement[];

  // Intro rise
  useEffect(() => {
    if (!introDone) return;
    getLines().forEach((el, i) => {
      el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
        duration: 800,
        delay: 120 + i * 55,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [introDone]);

  // Slide swap
  useEffect(() => {
    if (currentIndex === prevIdxRef.current) return;
    prevIdxRef.current = currentIndex;

    const outDist = slideDir > 0 ? '-110%' : '110%';
    getLines().forEach((el, i) => {
      el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${outDist})` }], {
        duration: 420,
        delay: i * 55,
        easing: EXIT,
        fill: 'forwards',
      });
    });

    const t = setTimeout(() => {
      animInRef.current = true;
      setDisplayedIdx(currentIndex);
    }, 390);
    return () => clearTimeout(t);
  }, [currentIndex, slideDir]);

  useLayoutEffect(() => {
    if (!animInRef.current) return;
    animInRef.current = false;
    const inDist = slideDir > 0 ? '110%' : '-110%';
    getLines().forEach((el, i) => {
      el.animate([{ transform: `translateY(${inDist})` }, { transform: 'translateY(0)' }], {
        duration: 760,
        delay: i * 55,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [displayedIdx, slideDir]);

  const look = LOOKS[displayedIdx];
  const totalUsd = getLookTotal(look);

  const handleAddLook = () => {
    const activeLook = LOOKS[currentIndex];
    activeLook.items.forEach((item, i) => {
      setTimeout(() => {
        const tagEl = document.querySelector<HTMLElement>(
          `.layer.is-active [data-spot-tag="${item.id}"]`
        );
        addToBag(activeLook, item, item.color, 'M');
        launchFlyToBag(activeLook, item, tagEl, triggerBagLandBump);
      }, i * 220);
    });
  };

  return (
    <aside className="info">
      <div className="info-mask">
        <span className="info-title" ref={line0Ref}>
          {look.collab}
        </span>
      </div>
      <div className="info-mask">
        <span className="info-title" ref={line1Ref}>
          Season: {look.season}
        </span>
      </div>
      <div className="info-mask">
        <span className="info-sub mt" ref={line2Ref}>
          This look {look.items.length} positions
        </span>
      </div>
      <div className="info-mask">
        <span className="info-sub" ref={line3Ref}>
          Size: S-M-L-XL
        </span>
      </div>
      <div className="info-total-wrap">
        <div className="info-total-row" ref={line4Ref}>
          <span>
            Total:{' '}
            <span className="info-total-val" data-usd={totalUsd}>
              {formatPrice(totalUsd, currency)}
            </span>
          </span>
          <button
            type="button"
            className="add-look-btn"
            data-cur="Add look"
            aria-label="Add entire look to bag"
            onClick={handleAddLook}
          >
            +
          </button>
        </div>
      </div>
    </aside>
  );
}
