import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, LOOKS, SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { LookData, LookItem } from '@/types';
import { formatPrice } from '@/utils/format';

const GarmentViewer3D = lazy(() =>
  import('@/canvas/scenes/GarmentViewer3D').then((m) => ({
    default: m.GarmentViewer3D,
  }))
);

export function QuickViewDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const qvState = useAppStore((s) => s.qvState);
  const currency = useAppStore((s) => s.currency);
  const bag = useAppStore((s) => s.bag);
  const wishlist = useAppStore((s) => s.wishlist);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const openOverlay = useAppStore((s) => s.openOverlay);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const setSizeGuideOpen = useAppStore((s) => s.setSizeGuideOpen);
  const toggleWishlist = useAppStore((s) => s.toggleWishlist);
  const setQvColor = useAppStore((s) => s.setQvColor);
  const setQvSize = useAppStore((s) => s.setQvSize);
  const setQvAdded = useAppStore((s) => s.setQvAdded);
  const addToBag = useAppStore((s) => s.addToBag);
  const getItemStock = useAppStore((s) => s.getItemStock);
  const showToast = useAppStore((s) => s.showToast);

  const isOpen = activeOverlay === 'qv' && !!qvState;

  // Group try-on slides by identical basePlate so only the garment swaps on the same model
  const slideEntries: { look: LookData; item: LookItem }[] = useMemo(() => {
    if (!qvState) return [];
    const { item, look } = qvState;
    if (item.tryOn) {
      const base = item.tryOn.basePlate;
      return ALL_ARCHIVE_ENTRIES.filter((e) => e.item.tryOn?.basePlate === base).map(
        (e) => ({ look: e.look, item: e.item })
      );
    }
    const dept = item.department ?? 'MEN';
    const sameDept = ALL_ARCHIVE_ENTRIES.filter(
      (e) => e.department === dept && !e.item.tryOn
    ).map((e) => ({ look: e.look, item: e.item }));
    if (sameDept.some((e) => e.item.id === item.id)) return sameDept;
    return [{ look, item }, ...sameDept];
  }, [qvState?.item.id]);

  const initialIdx = useMemo(() => {
    if (!qvState || slideEntries.length === 0) return 0;
    const idx = slideEntries.findIndex((e) => e.item.id === qvState.item.id);
    return idx >= 0 ? idx : 0;
  }, [qvState?.item.id, slideEntries]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [copyIdx, setCopyIdx] = useState(0);
  const [pillIdx, setPillIdx] = useState(0);
  const [pillFading, setPillFading] = useState(false);
  const [railOrder, setRailOrder] = useState<[number, number]>([1, 2]);
  const [swapPair, setSwapPair] = useState<{ from: number; to: number; id: number } | null>(null);
  const [activeSwatch, setActiveSwatch] = useState(0);
  const [sizeError, setSizeError] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');

  const stageRef = useRef<HTMLElement>(null);
  const centerBoxRef = useRef<HTMLDivElement>(null);
  const newPlateRef = useRef<HTMLDivElement>(null);
  const flyLayerRef = useRef<HTMLDivElement>(null);
  const slot0Ref = useRef<HTMLButtonElement>(null);
  const slot1Ref = useRef<HTMLButtonElement>(null);
  const titleSpanRef = useRef<HTMLHeadingElement>(null);
  const priceSpanRef = useRef<HTMLSpanElement>(null);

  const activeIdxRef = useRef(0);
  const busyRef = useRef(false);
  const queuedRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const userHoldUntilRef = useRef(0);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const swapTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wheelAccRef = useRef(0);
  const wheelLastStepRef = useRef(0);
  const wheelResetRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const totalSlides = slideEntries.length || 1;
  const bagCount = bag.reduce((s, e) => s + e.qty, 0);

  const clearSwapTimers = () => {
    swapTimersRef.current.forEach(clearTimeout);
    swapTimersRef.current = [];
  };

  const launchRailFlyer = useCallback(
    (entry: { look: LookData; item: LookItem }, sourceEl: HTMLElement | null) => {
      if (!centerBoxRef.current || !flyLayerRef.current) return;
      const targetRect = centerBoxRef.current.getBoundingClientRect();
      const srcEl = sourceEl || slot0Ref.current;
      const srcRect = srcEl
        ? srcEl.getBoundingClientRect()
        : {
            left: window.innerWidth - 220,
            top: window.innerHeight * 0.45,
            width: 140,
            height: 186,
          };

      const flyer = document.createElement('div');
      flyer.className = 'qv-fly-card';
      flyer.style.left = `${targetRect.left}px`;
      flyer.style.top = `${targetRect.top}px`;
      flyer.style.width = `${targetRect.width}px`;
      flyer.style.height = `${targetRect.height}px`;

      if (entry.item.tryOn?.packshot) {
        const { sheet, sheetSize, x, y, w, h } = entry.item.tryOn.packshot;
        flyer.style.background = 'transparent';
        flyer.style.border = '0';
        const wrap = document.createElement('div');
        wrap.style.cssText =
          'width:100%;height:100%;display:grid;place-items:center;';
        const box = document.createElement('div');
        box.style.cssText = `position:relative;aspect-ratio:${w}/${h};width:72%;max-height:76%;overflow:hidden;transform:translateY(4%);`;
        const img = document.createElement('img');
        img.src = sheet;
        img.alt = '';
        img.style.cssText = `position:absolute;left:${(-x / w) * 100}%;top:${
          (-y / h) * 100
        }%;width:${(sheetSize / w) * 100}%;height:${
          (sheetSize / h) * 100
        }%;max-width:none;pointer-events:none;`;
        box.appendChild(img);
        wrap.appendChild(box);
        flyer.appendChild(wrap);
      } else {
        const img = document.createElement('img');
        img.className = 'crop-img';
        img.src = entry.item.img || entry.look.img;
        img.alt = '';
        if (entry.item.img) {
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.left = '0';
          img.style.top = '0';
          img.style.objectFit = 'cover';
        } else {
          img.style.width = `${entry.item.z * 100}%`;
          img.style.transform = `translate(${-entry.item.x * 100}%, ${
            -entry.item.y * 100
          }%)`;
        }
        flyer.appendChild(img);
      }

      flyLayerRef.current.appendChild(flyer);

      const dx =
        srcRect.left + srcRect.width / 2 - (targetRect.left + targetRect.width / 2);
      const dy =
        srcRect.top + srcRect.height / 2 - (targetRect.top + targetRect.height / 2);
      const s = Math.max(0.25, srcRect.width / targetRect.width);
      const fromRail = !!sourceEl;

      flyer.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})` },
          { transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        {
          duration: 950,
          delay: 60,
          easing: 'cubic-bezier(.22,.9,.3,1)',
          fill: 'both',
        }
      );

      const opAnim = flyer.animate(
        fromRail
          ? [
              { opacity: 1, offset: 0 },
              { opacity: 1, offset: 0.45 },
              { opacity: 0.6, offset: 0.72 },
              { opacity: 0, offset: 1 },
            ]
          : [
              { opacity: 0, offset: 0 },
              { opacity: 1, offset: 0.18 },
              { opacity: 0.6, offset: 0.72 },
              { opacity: 0, offset: 1 },
            ],
        {
          duration: 1010,
          delay: 60,
          easing: 'ease-in-out',
          fill: 'both',
        }
      );

      opAnim.onfinish = () => flyer.remove();
    },
    []
  );

  const scheduleAuto = useCallback(
    (swapFn: (idx: number, src?: HTMLElement | null, isAuto?: boolean) => void) => {
      clearTimeout(autoTimerRef.current);
      if (!isOpen || pausedRef.current || totalSlides <= 1) return;
      const current = slideEntries[activeIdxRef.current];
      if (!current?.item.tryOn) return; // Autoplay loop runs on VESTRA try-on plates; manual on standalone items
      const now = performance.now();
      const wait = Math.max(2000, userHoldUntilRef.current - now);
      autoTimerRef.current = setTimeout(() => {
        if (!useAppStore.getState().activeOverlay || pausedRef.current || busyRef.current) {
          return;
        }
        const next = (activeIdxRef.current + 1) % totalSlides;
        swapFn(next, slot0Ref.current, true);
      }, wait);
    },
    [isOpen, slideEntries, totalSlides]
  );

  const swapTo = useCallback(
    (targetRaw: number, sourceEl: HTMLElement | null = null, isAuto = false) => {
      if (totalSlides <= 1) return;
      const target = ((targetRaw % totalSlides) + totalSlides) % totalSlides;
      if (!isAuto) {
        userHoldUntilRef.current = performance.now() + 6000;
      }
      if (busyRef.current) {
        queuedRef.current = target === activeIdxRef.current ? null : target;
        return;
      }
      if (target === activeIdxRef.current) return;

      busyRef.current = true;
      clearTimeout(autoTimerRef.current);
      clearSwapTimers();

      const prev = activeIdxRef.current;
      activeIdxRef.current = target;
      setActiveIdx(target);
      setActiveSwatch(0);
      setSizeError(false);
      setSwapPair({ from: prev, to: target, id: Date.now() });

      const nextEntry = slideEntries[target];
      if (nextEntry) {
        setQvColor(nextEntry.item.color);
        const szList = nextEntry.item.sizes ?? SIZES;
        if (szList.length === 1) setQvSize(szList[0]);
        else if (qvState?.size && !szList.includes(qvState.size)) setQvSize('');
      }

      // 1. Fade non-flying rail card
      [slot0Ref.current, slot1Ref.current].forEach((el) => {
        if (!el || el === sourceEl) return;
        el.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200,
          delay: 100,
          easing: 'linear',
          fill: 'forwards',
        });
      });

      // 2. Old title & price roll out (100-350ms)
      [titleSpanRef.current, priceSpanRef.current].forEach((el) => {
        el?.animate(
          [{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }],
          {
            duration: 250,
            delay: 100,
            easing: 'cubic-bezier(.55,0,.8,.3)',
            fill: 'forwards',
          }
        );
      });

      // 3. Glide flyer from rail to center (60-1070ms)
      if (nextEntry) launchRailFlyer(nextEntry, sourceEl);

      // 4. Swap copy & roll new title/price in (350-800ms)
      const tCopy = setTimeout(() => {
        setCopyIdx(target);
        requestAnimationFrame(() => {
          [titleSpanRef.current, priceSpanRef.current].forEach((el) => {
            el?.animate(
              [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
              {
                duration: 450,
                easing: 'cubic-bezier(.22,.61,.36,1)',
                fill: 'both',
              }
            );
          });
        });
      }, 350);

      // 5. Refill rail & swap floating cart pill (600ms)
      const tRail = setTimeout(() => {
        setPillFading(true);
        setRailOrder([
          (target + 1) % totalSlides,
          (target + 2) % totalSlides,
        ]);
        requestAnimationFrame(() => {
          [slot0Ref.current, slot1Ref.current].forEach((el) => {
            el?.getAnimations().forEach((a) => a.cancel());
            el?.animate(
              [
                { transform: 'translateX(45px)', opacity: 0 },
                {
                  transform: 'translateX(0)',
                  opacity: el.classList.contains('is-peek') ? 0.72 : 1,
                },
              ],
              {
                duration: 350,
                easing: 'cubic-bezier(.22,.61,.36,1)',
                fill: 'both',
              }
            );
          });
        });
        setTimeout(() => {
          setPillIdx(target);
          setPillFading(false);
        }, 150);
      }, 600);

      // 6. Complete swap (1200ms)
      const tDone = setTimeout(() => {
        setSwapPair(null);
        busyRef.current = false;
        if (queuedRef.current !== null && queuedRef.current !== activeIdxRef.current) {
          const nextQ = queuedRef.current;
          queuedRef.current = null;
          swapTo(nextQ, slot0Ref.current, false);
        } else {
          queuedRef.current = null;
          scheduleAuto(swapTo);
        }
      }, 1200);

      swapTimersRef.current.push(tCopy, tRail, tDone);
    },
    [launchRailFlyer, qvState?.size, scheduleAuto, setQvColor, setQvSize, slideEntries, totalSlides]
  );

  // Cross-dissolve new plate when swapPair mounts
  useLayoutEffect(() => {
    if (!swapPair || !newPlateRef.current) return;
    newPlateRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 760,
      delay: 420,
      easing: 'cubic-bezier(.45,0,.25,1)',
      fill: 'both',
    });
  }, [swapPair]);

  // Reset stage when opened for an item
  useEffect(() => {
    if (!isOpen || !qvState) return;
    clearSwapTimers();
    clearTimeout(autoTimerRef.current);
    busyRef.current = false;
    queuedRef.current = null;
    pausedRef.current = false;
    userHoldUntilRef.current = 0;

    activeIdxRef.current = initialIdx;
    setActiveIdx(initialIdx);
    setCopyIdx(initialIdx);
    setPillIdx(initialIdx);
    setPillFading(false);
    setRailOrder([
      (initialIdx + 1) % totalSlides,
      (initialIdx + 2) % totalSlides,
    ]);
    setSwapPair(null);
    setActiveSwatch(0);
    setSizeError(false);

    const activeEntry = slideEntries[initialIdx];
    if (activeEntry) {
      const szList = activeEntry.item.sizes ?? SIZES;
      if (szList.length === 1) setQvSize(szList[0]);
      setQvColor(activeEntry.item.color);
    }

    scheduleAuto(swapTo);

    return () => {
      clearTimeout(autoTimerRef.current);
      clearSwapTimers();
      flyLayerRef.current?.replaceChildren();
    };
  }, [isOpen, qvState?.item.id]);

  // Keyboard & visibility pause while open
  useEffect(() => {
    if (!isOpen) return;

    const stepDir = (dir: 1 | -1) => {
      const base = queuedRef.current !== null ? queuedRef.current : activeIdxRef.current;
      const target = ((base + dir) % totalSlides + totalSlides) % totalSlides;
      swapTo(target, dir > 0 ? slot0Ref.current : null, false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        stepDir(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        stepDir(-1);
      }
    };

    const onVis = () => {
      pausedRef.current = document.hidden;
      if (!document.hidden) scheduleAuto(swapTo);
      else clearTimeout(autoTimerRef.current);
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isOpen, scheduleAuto, swapTo, totalSlides]);

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (viewMode === '3d') return;
    e.stopPropagation();
    const dy =
      e.deltaMode === 1
        ? e.deltaY * 16
        : e.deltaMode === 2
        ? e.deltaY * window.innerHeight
        : e.deltaY;
    if (Math.abs(dy) < 2) return;

    if (
      wheelAccRef.current !== 0 &&
      Math.sign(dy) !== Math.sign(wheelAccRef.current)
    ) {
      wheelAccRef.current = 0;
    }
    wheelAccRef.current += dy;

    clearTimeout(wheelResetRef.current);
    wheelResetRef.current = setTimeout(() => {
      wheelAccRef.current = 0;
    }, 250);

    const now = performance.now();
    if (
      Math.abs(wheelAccRef.current) >= 50 &&
      now - wheelLastStepRef.current >= 140
    ) {
      const dir = wheelAccRef.current > 0 ? 1 : -1;
      wheelAccRef.current = 0;
      wheelLastStepRef.current = now;
      const base = queuedRef.current !== null ? queuedRef.current : activeIdxRef.current;
      const target = ((base + dir) % totalSlides + totalSlides) % totalSlides;
      swapTo(target, dir > 0 ? slot0Ref.current : null, false);
    }
  };

  const pauseEnter = () => {
    pausedRef.current = true;
    clearTimeout(autoTimerRef.current);
  };

  const pauseLeave = () => {
    pausedRef.current = false;
    scheduleAuto(swapTo);
  };

  if (!qvState || slideEntries.length === 0) {
    return <section className="qv-stage-overlay" aria-label="Garment variant stage" />;
  }

  const activeEntry = slideEntries[activeIdx] ?? slideEntries[0];
  const copyEntry = slideEntries[copyIdx] ?? slideEntries[0];
  const pillEntry = slideEntries[pillIdx] ?? slideEntries[0];

  const { item, look } = activeEntry;
  const { size, color, added } = qvState;
  const lookIdx = LOOKS.indexOf(look);
  const itemSizes = item.sizes ?? SIZES;
  const isTryOn = !!item.tryOn;

  const handleAdd = (sourceEl?: HTMLElement | null) => {
    if (!size) {
      setSizeError(true);
      setShakeTick((t) => t + 1);
      return;
    }
    setQvAdded(true);
    addToBag(look, item, color || item.color, size);
    launchFlyToBag(look, item, sourceEl || centerBoxRef.current, triggerBagLandBump);
    setTimeout(() => setQvAdded(false), 1500);
  };

  const renderCenterPlate = (entry: { look: LookData; item: LookItem }) => {
    if (entry.item.tryOn) {
      return (
        <img
          className="qv-tryon-img"
          src={entry.item.tryOn.wearPlate}
          alt={entry.item.name}
        />
      );
    }
    return (
      <>
        <CropImage
          look={entry.look}
          item={entry.item}
          multiplier={1}
          preferPackshot={false}
        />
        <div className="qv-plate-rim" />
      </>
    );
  };

  return (
    <section
      ref={stageRef}
      className={`qv-stage-overlay${isOpen ? ' is-open' : ''}`}
      aria-label="Garment variant stage"
      onWheel={handleWheel}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, summary, details')) return;
        touchStartRef.current = { x: e.clientX, y: e.clientY };
        pauseEnter();
      }}
      onPointerUp={(e) => {
        pauseLeave();
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) < 40) return;
        const dir =
          Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1;
        const base = queuedRef.current !== null ? queuedRef.current : activeIdxRef.current;
        const target = ((base + dir) % totalSlides + totalSlides) % totalSlides;
        swapTo(target, dir > 0 ? slot0Ref.current : null, false);
      }}
    >
      {/* Top Bar */}
      <div className="qv-topbar">
        <button
          type="button"
          className="tlink"
          data-cur="Back"
          onClick={closeOverlays}
        >
          ← Back
        </button>

        <span className="qv-top-brand">
          {isTryOn ? 'VESTRA × OBVERSE' : 'OBVERSE'}
        </span>

        <div className="qv-top-actions">
          <div className="qv-mode-switch" role="tablist" aria-label="View mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '2d'}
              className={`qv-mode-btn${viewMode === '2d' ? ' is-active' : ''}`}
              onClick={() => setViewMode('2d')}
            >
              2D Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '3d'}
              className={`qv-mode-btn${viewMode === '3d' ? ' is-active' : ''}`}
              onClick={() => {
                setViewMode('3d');
                pauseEnter();
              }}
            >
              3D Orbit
            </button>
          </div>
          <button
            type="button"
            className="tlink"
            data-cur="Share"
            onClick={() => {
              const dept = (item.department ?? 'MEN').toLowerCase();
              const shareUrl = `${window.location.origin}${window.location.pathname}#${dept}/${item.id}`;
              navigator.clipboard?.writeText(shareUrl).catch(() => {});
              showToast('Product link copied');
            }}
          >
            Share
          </button>
          <button
            type="button"
            className="tlink"
            data-cur={wishlist.includes(item.id) ? 'Saved' : 'Save'}
            onClick={() => toggleWishlist(item.id, item.name)}
          >
            {wishlist.includes(item.id) ? '♥ Saved' : '♡ Save'}
          </button>
          <button
            type="button"
            id="qvBagBtn"
            className="tlink"
            data-cur="Bag"
            onClick={() => openOverlay('bag')}
          >
            Bag ({bagCount})
          </button>
          <button
            type="button"
            className="close-btn"
            data-cur="Close"
            aria-label="Close"
            onClick={closeOverlays}
          >
            ×
          </button>
        </div>
      </div>

      {/* Center Garment Showcase */}
      <div className="qv-hero-center">
        <div className="qv-pedestal" />
        <div
          className={`qv-plate-box${isTryOn && viewMode === '2d' ? ' is-tryon' : ''}`}
          ref={centerBoxRef}
        >
          {viewMode === '3d' ? (
            <Suspense fallback={<div className="qv-3d-loading">Loading 3D Specimen…</div>}>
              <GarmentViewer3D
                item={item}
                colorHex={item.swatches[activeSwatch] || item.swatches[0] || '#1d1f26'}
              />
            </Suspense>
          ) : (
            <>
              {isTryOn && item.tryOn && (
                <img
                  className="qv-tryon-img"
                  src={item.tryOn.basePlate}
                  alt=""
                  style={{ zIndex: 0 }}
                />
              )}

              {swapPair ? (
                <>
                  <div className="qv-plate-layer" style={{ zIndex: 1 }}>
                    {renderCenterPlate(slideEntries[swapPair.from] ?? activeEntry)}
                  </div>
                  <div
                    key={swapPair.id}
                    ref={newPlateRef}
                    className="qv-plate-layer"
                    style={{ zIndex: 2, opacity: 0 }}
                  >
                    {renderCenterPlate(slideEntries[swapPair.to] ?? activeEntry)}
                  </div>
                </>
              ) : (
                <div className="qv-plate-layer" style={{ zIndex: 1 }}>
                  {renderCenterPlate(activeEntry)}
                </div>
              )}

              <span className="qv-detail-tag">
                {isTryOn ? 'VIRTUAL TRY-ON' : item.code} · {String(activeIdx + 1).padStart(2, '0')}/
                {String(totalSlides).padStart(2, '0')}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Flyer Layer */}
      <div className="qv-fly-layer" ref={flyLayerRef} />

      {/* Left Copy Column */}
      <div className="qv-left-col">
        <div className="qv-eyebrow">
          {isTryOn
            ? 'NEW SEASON · TRY-ON'
            : `${item.department ? `${item.department} · ` : ''}${item.code}${
                lookIdx >= 0 ? ` · LOOK 0${lookIdx + 1}` : ` · ${look.season}`
              }`}
        </div>

        <div className="qv-mask qv-mask-title">
          <h2 className="qv-stage-title" ref={titleSpanRef}>
            {copyEntry.item.name}
          </h2>
        </div>
        <div className="qv-variant-sub">
          {copyEntry.look.collab} · {color || copyEntry.item.color}
        </div>

        <div className="qv-mask qv-mask-price">
          <span
            className="qv-stage-price"
            ref={priceSpanRef}
            data-usd={copyEntry.item.price}
          >
            {formatPrice(copyEntry.item.price, currency)}
          </span>
        </div>

        <p className="qv-stage-desc">{item.desc}</p>

        {/* Swatches */}
        <div className="qv-row-head" style={{ marginTop: '14px' }}>
          <span>COLOUR</span>
          <span className="qv-row-val">{color || item.color}</span>
        </div>
        <div
          className="swatches"
          onPointerEnter={pauseEnter}
          onPointerLeave={pauseLeave}
        >
          {item.swatches.map((hex, i) => (
            <button
              key={hex}
              type="button"
              className={`swatch${activeSwatch === i ? ' is-active' : ''}`}
              style={{ background: hex }}
              aria-label={`Colour ${i + 1}`}
              onClick={() => {
                setActiveSwatch(i);
                setQvColor(i === 0 ? item.color : `${item.color} Alt ${i}`);
              }}
            />
          ))}
        </div>

        {/* Size Grid */}
        <div className="qv-row-head" style={{ marginTop: '14px' }}>
          <span>SIZE</span>
          <button
            type="button"
            className={`qv-row-val tlink${sizeError ? ' is-err' : ''}`}
            data-cur="Size guide"
            onClick={() => setSizeGuideOpen(true)}
          >
            {sizeError ? 'Select a size' : 'Size guide →'}
          </button>
        </div>
        <div
          key={shakeTick}
          className={`size-grid${sizeError ? ' is-shake' : ''}`}
          style={itemSizes.length === 1 ? { gridTemplateColumns: '1fr' } : undefined}
          onPointerEnter={pauseEnter}
          onPointerLeave={pauseLeave}
        >
          {itemSizes.map((sz) => {
            const avail = getItemStock(item.id, sz);
            const isOut = avail <= 0;
            const isLow = avail > 0 && avail <= 2;
            return (
              <button
                key={sz}
                type="button"
                disabled={isOut}
                className={`size-box${size === sz ? ' is-active' : ''}${isOut ? ' is-out' : ''}`}
                data-cur={isOut ? 'Sold out' : `Size ${sz}`}
                onClick={() => {
                  if (isOut) return;
                  setQvSize(sz);
                  setSizeError(false);
                }}
              >
                <span>{sz}</span>
                {isLow && <em className="size-stock-tag">{avail} left</em>}
                {isOut && <em className="size-stock-tag">Out</em>}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="qv-stage-shop-btn"
          data-cur="Add to bag"
          onPointerEnter={pauseEnter}
          onPointerLeave={pauseLeave}
          onClick={() => handleAdd(centerBoxRef.current)}
        >
          <span>{added ? 'Added ✓' : 'Shop Now'}</span>
          <span>→</span>
        </button>

        <div className="qv-accordions" style={{ marginTop: '12px' }}>
          <details>
            <summary>
              Composition <span>+</span>
            </summary>
            <p>
              3-layer technical textile with DWR finish, sealed seams, and matte
              anodized hardware.
            </p>
          </details>
          <details>
            <summary>
              Fit &amp; care <span>+</span>
            </summary>
            <p>
              Architectural cut. Machine wash cold on gentle cycle or spot clean; hang
              dry.
            </p>
          </details>
        </div>

        {/* Complete the Look Cross-Sell Bundle */}
        {(() => {
          const dept = item.department ?? 'MEN';
          const mates = ALL_ARCHIVE_ENTRIES.filter(
            (e) =>
              e.department === dept &&
              e.item.id !== item.id &&
              e.category !== item.category
          ).slice(0, 2);
          if (mates.length === 0) return null;
          return (
            <div className="qv-bundle">
              <div className="qv-bundle-head">
                <span>COMPLETE THE LOOK</span>
                <button
                  type="button"
                  className="tlink"
                  style={{ fontSize: '11px' }}
                  onClick={() => {
                    mates.forEach((m, i) => {
                      const defSz =
                        (m.item.sizes && m.item.sizes[1]) || m.item.sizes?.[0] || 'M';
                      setTimeout(
                        () => addToBag(m.look, m.item, m.item.color, defSz),
                        i * 180
                      );
                    });
                    triggerBagLandBump();
                  }}
                >
                  Add Bundle +
                </button>
              </div>
              <div className="qv-bundle-list">
                {mates.map((m) => (
                  <button
                    key={m.item.id}
                    type="button"
                    className="qv-bundle-item"
                    data-cur="Switch"
                    onClick={() => openQuickView(m.look, m.item)}
                  >
                    <div className="qv-bundle-thumb">
                      <CropImage look={m.look} item={m.item} multiplier={0.9} />
                    </div>
                    <div className="qv-bundle-meta">
                      <strong>{m.item.name}</strong>
                      <span>{formatPrice(m.item.price, currency)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Right Rail: Distinct Garments / Packshots */}
      {totalSlides > 1 && (
        <div className="qv-rail">
          <div className="qv-rail-slots">
            {railOrder.map((vIdx, slotPos) => {
              const entry = slideEntries[vIdx] ?? slideEntries[0];
              const isSlot0 = slotPos === 0;
              return (
                <button
                  key={`${entry.item.id}-${slotPos}`}
                  ref={isSlot0 ? slot0Ref : slot1Ref}
                  type="button"
                  className={`qv-rail-card${isSlot0 ? '' : ' is-peek'}${
                    entry.item.tryOn ? ' is-packshot' : ''
                  }`}
                  data-cur={entry.item.name}
                  onPointerEnter={pauseEnter}
                  onPointerLeave={pauseLeave}
                  onClick={(e) => swapTo(vIdx, e.currentTarget, false)}
                >
                  <CropImage
                    look={entry.look}
                    item={entry.item}
                    multiplier={entry.item.img ? 1 : 0.9}
                    preferPackshot={true}
                  />
                  <div className="qv-rail-cap">
                    <strong>{entry.item.name}</strong>
                    <span>{entry.item.color}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="qv-dashes"
            onPointerEnter={pauseEnter}
            onPointerLeave={pauseLeave}
          >
            {slideEntries.map((entry, i) => (
              <button
                key={entry.item.id}
                type="button"
                className={`qv-dash${activeIdx === i ? ' is-active' : ''}`}
                data-cur={entry.item.name}
                aria-label={entry.item.name}
                onClick={() => swapTo(i, slot0Ref.current, false)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="qv-hint-right">Scroll or click rail →</div>

      {/* Bottom-Centre Floating Cart Pill */}
      <div
        className="qv-pill"
        onPointerEnter={pauseEnter}
        onPointerLeave={pauseLeave}
      >
        <div className={`qv-pill-body${pillFading ? ' is-fading' : ''}`}>
          <div className="qv-pill-thumb">
            <CropImage
              look={pillEntry.look}
              item={pillEntry.item}
              multiplier={pillEntry.item.img ? 1 : 0.85}
              preferPackshot={true}
            />
          </div>
          <div className="qv-pill-meta">
            <div className="qv-pill-name">{pillEntry.item.name}</div>
            <div className="qv-pill-sub">{pillEntry.item.color}</div>
          </div>
          <span className="qv-pill-price" data-usd={pillEntry.item.price}>
            {formatPrice(pillEntry.item.price, currency)}
          </span>
        </div>

        <button
          type="button"
          className="qv-pill-btn"
          data-cur="Add to bag"
          onClick={() => handleAdd(centerBoxRef.current)}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          >
            <path d="M3.5 5.5 h9 l-.7 8 h-7.6 z" />
            <path d="M6 7 V4.6 a2 2 0 0 1 4 0 V7" />
          </svg>
          <span>{added ? 'Added ✓' : 'Add to bag'}</span>
        </button>
      </div>
    </section>
  );
}
