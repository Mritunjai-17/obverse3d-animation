import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HoldZoomLens } from '@/canvas/effects/HoldZoomLens';
import { LookLayer, animateSpotsIn, animateSpotsOut } from '@/canvas/models/LookLayer';
import { Wordmark } from '@/canvas/scenes/Wordmark';

const StudioBackdrop3D = lazy(() =>
  import('@/canvas/scenes/StudioBackdrop3D').then((m) => ({ default: m.StudioBackdrop3D })),
);
import { EASE, LOOKS, OUT, TRANSITION_MS } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import type { FigureGeometry } from '@/types';

interface LookbookStageProps {
  children: React.ReactNode;
  stageApiRef: React.MutableRefObject<((nextIdx: number, dir: number) => void) | null>;
}

interface TransitionState {
  from: number;
  to: number;
  dir: number;
  id: number;
}

export function LookbookStage({ children, stageApiRef }: LookbookStageProps) {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const introDone = useAppStore((s) => s.introDone);
  const setCurrentIndex = useAppStore((s) => s.setCurrentIndex);
  const setCursorLabel = useAppStore((s) => s.setCursorLabel);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const toggleFullscreen = useAppStore((s) => s.toggleFullscreen);

  const [transition, setTransition] = useState<TransitionState | null>(null);
  const [slideDir, setSlideDir] = useState(1);
  const [lensOpen, setLensOpen] = useState(false);
  const [lensPointer, setLensPointer] = useState({ x: 0, y: 0 });
  const lensOpenRef = useRef(false);
  const leavingFigTransformRef = useRef('none');

  const stageRef = useRef<HTMLDivElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const activeLayerRef = useRef<HTMLDivElement>(null);
  const activeFigRef = useRef<HTMLDivElement>(null);
  const activeFigInRef = useRef<HTMLDivElement>(null);
  const oldLayerRef = useRef<HTMLDivElement>(null);
  const oldFigRef = useRef<HTMLDivElement>(null);
  const activeGeomRef = useRef<FigureGeometry | null>(null);

  const busyRef = useRef(false);
  const dragRef = useRef<{
    id: number;
    x0: number;
    y0: number;
    dx: number;
    moved: boolean;
    captured: boolean;
  } | null>(null);
  const zoomTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wheelLockRef = useRef(0);
  const mouseRef = useRef({ mx: 0, my: 0, sx: 0, sy: 0 });

  const handleGeomUpdate = useCallback((geom: FigureGeometry) => {
    activeGeomRef.current = geom;
  }, []);

  const go = useCallback(
    (nextIdx: number, dir = 1) => {
      const cur = useAppStore.getState().currentIndex;
      const n = ((nextIdx % LOOKS.length) + LOOKS.length) % LOOKS.length;
      if (busyRef.current || n === cur) return;
      busyRef.current = true;
      leavingFigTransformRef.current = activeFigRef.current?.style.transform || 'none';
      setSlideDir(dir);
      setTransition({ from: cur, to: n, dir, id: Date.now() });
      setCurrentIndex(n, dir);
    },
    [setCurrentIndex]
  );

  useEffect(() => {
    stageApiRef.current = go;
  }, [go, stageApiRef]);

  // Intro reveal for Look 01
  useEffect(() => {
    if (!introDone || !activeLayerRef.current || !activeFigRef.current) return;
    const layer = activeLayerRef.current;
    const fig = activeFigRef.current;

    layer.querySelectorAll<HTMLElement>('.spot-dot, .spot-leg').forEach((el) => {
      el.style.transform = 'scale(0)';
    });
    layer.querySelectorAll<HTMLElement>('.spot-tag').forEach((el) => {
      el.style.clipPath = 'inset(0 0 0 100%)';
    });

    fig.animate(
      [
        { transform: 'translateY(14vh) scale(1.08)', clipPath: 'inset(100% 0 0 0)' },
        { transform: 'translateY(0) scale(1)', clipPath: 'inset(0 0 0 0)' },
      ],
      { duration: 1500, easing: OUT, fill: 'both' }
    );

    const t = setTimeout(() => animateSpotsIn(layer), 750);
    return () => clearTimeout(t);
  }, [introDone]);

  // Execute transition wipe when `transition` mounts both layers
  useLayoutEffect(() => {
    if (!transition) return;
    const newLayer = activeLayerRef.current;
    const oldLayer = oldLayerRef.current;
    const newFig = activeFigRef.current;
    const oldFig = oldFigRef.current;
    const seam = seamRef.current;
    if (!newLayer || !oldLayer || !newFig || !oldFig || !seam) return;

    const { dir } = transition;

    newLayer.querySelectorAll<HTMLElement>('.spot-dot, .spot-leg').forEach((el) => {
      el.style.transform = 'scale(0)';
    });
    newLayer.querySelectorAll<HTMLElement>('.spot-tag').forEach((el) => {
      el.style.clipPath = 'inset(0 0 0 100%)';
    });

    const newClipStart = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    const oldClipEnd = dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';

    newLayer.animate([{ clipPath: newClipStart }, { clipPath: 'inset(0 0 0 0)' }], {
      duration: TRANSITION_MS,
      easing: EASE,
      fill: 'both',
    });
    oldLayer.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: oldClipEnd }], {
      duration: TRANSITION_MS,
      easing: EASE,
      fill: 'forwards',
    });

    newFig.animate(
      [
        { transform: `translateX(${dir * 16}vw) scale(1.06)`, filter: 'blur(6px)' },
        { transform: 'translateX(0) scale(1)', filter: 'blur(0px)' },
      ],
      { duration: TRANSITION_MS + 150, easing: EASE, fill: 'none' }
    );

    oldFig.animate(
      [
        { transform: leavingFigTransformRef.current, filter: 'blur(0px)' },
        { transform: `translateX(${-dir * 22}vw) scale(.94)`, filter: 'blur(4px)' },
      ],
      { duration: TRANSITION_MS, easing: EASE, fill: 'forwards' }
    );

    const seamStart = dir > 0 ? '100vw' : '0vw';
    const seamEnd = dir > 0 ? '0vw' : '100vw';
    seam.animate(
      [
        { transform: `translateX(${seamStart})`, opacity: 1 },
        { transform: `translateX(${seamEnd})`, opacity: 1 },
      ],
      { duration: TRANSITION_MS, easing: EASE }
    );

    animateSpotsOut(oldLayer);
    const spotsTimer = setTimeout(() => {
      if (activeLayerRef.current) animateSpotsIn(activeLayerRef.current);
    }, TRANSITION_MS - 380);

    const doneTimer = setTimeout(() => {
      setTransition(null);
      busyRef.current = false;
    }, TRANSITION_MS);

    return () => {
      clearTimeout(spotsTimer);
      clearTimeout(doneTimer);
    };
  }, [transition]);

  // Parallax loop
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const m = mouseRef.current;
      m.sx += (m.mx - m.sx) * 0.06;
      m.sy += (m.my - m.sy) * 0.06;

      if (activeFigInRef.current && !dragRef.current) {
        activeFigInRef.current.style.transform = `translate3d(${m.sx * -18}px, ${
          m.sy * -10
        }px, 0) perspective(1400px) rotateY(${m.sx * 4}deg)`;
      }
      if (wordmarkWrapRef.current && !dragRef.current) {
        wordmarkWrapRef.current.style.transform = `translate(calc(-50% + ${
          m.sx * 46
        }px), calc(-50% + ${m.sy * 22}px))`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Pointer drag + hold-to-zoom + wheel + keyboard
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current.mx = e.clientX / window.innerWidth - 0.5;
      mouseRef.current.my = e.clientY / window.innerHeight - 0.5;

      if (lensOpenRef.current) {
        setLensPointer({ x: e.clientX, y: e.clientY });
        return;
      }

      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.moved) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
          clearTimeout(zoomTimerRef.current);
          dragRef.current = null;
          return;
        }
        if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
          d.moved = true;
          clearTimeout(zoomTimerRef.current);
          if (!d.captured) {
            d.captured = true;
            try {
              stageRef.current?.setPointerCapture(e.pointerId);
            } catch {
              // ignore if pointer already ended
            }
          }
        }
      }
      if (d.moved && activeFigRef.current && wordmarkWrapRef.current) {
        d.dx = dx;
        activeFigRef.current.style.transform = `translateX(${dx * 0.35}px) rotate(${
          dx * 0.004
        }deg)`;
        wordmarkWrapRef.current.style.transform = `translate(calc(-50% + ${
          -dx * 0.08
        }px), -50%)`;
        setCursorLabel(dx < 0 ? 'Next →' : '← Prev');
      }
    };

    const endDrag = (e: PointerEvent) => {
      clearTimeout(zoomTimerRef.current);
      if (lensOpenRef.current) {
        lensOpenRef.current = false;
        setLensOpen(false);
        setCursorLabel('');
      }
      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      const { dx, moved } = d;
      dragRef.current = null;
      setCursorLabel('');

      if (moved && activeFigRef.current) {
        const fig = activeFigRef.current;
        if (Math.abs(dx) > 70) {
          const dir = dx < 0 ? 1 : -1;
          go(useAppStore.getState().currentIndex + dir, dir);
        } else {
          fig.animate(
            [{ transform: fig.style.transform }, { transform: 'translateX(0) rotate(0deg)' }],
            { duration: 700, easing: OUT }
          );
          fig.style.transform = '';
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (useAppStore.getState().activeOverlay || busyRef.current) return;
      const now = performance.now();
      if (now < wheelLockRef.current) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 18) {
        wheelLockRef.current = now + 1300;
        const dir = e.deltaX > 0 ? 1 : -1;
        go(useAppStore.getState().currentIndex + dir, dir);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeOverlays();
        return;
      }
      if ((document.activeElement as HTMLElement | null)?.id === 'searchInput') return;
      if (useAppStore.getState().activeOverlay) return;
      if (e.key === 'ArrowRight') go(useAppStore.getState().currentIndex + 1, 1);
      else if (e.key === 'ArrowLeft') go(useAppStore.getState().currentIndex - 1, -1);
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [go, closeOverlays, setCursorLabel, toggleFullscreen]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (useAppStore.getState().activeOverlay || busyRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, .spot-tag, .nav, .info, .hint, .curr-wrap')) return;

    const onHit = !!target.closest('.hit');
    dragRef.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      dx: 0,
      moved: false,
      captured: false,
    };

    if (onHit) {
      const cx = e.clientX;
      const cy = e.clientY;
      zoomTimerRef.current = setTimeout(() => {
        if (dragRef.current && !dragRef.current.moved) {
          lensOpenRef.current = true;
          setLensPointer({ x: cx, y: cy });
          setLensOpen(true);
          setCursorLabel('Zoom');
        }
      }, 200);
    }
  };

  const activeLook = LOOKS[currentIndex];
  const seamLook = transition ? LOOKS[transition.to] : activeLook;

  return (
    <>
      <div
        className={`stage${introDone ? '' : ' is-preintro'}`}
        id="stage"
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
      >
        <Suspense fallback={null}>
          <StudioBackdrop3D />
        </Suspense>
        <Wordmark wrapRef={wordmarkWrapRef} slideDir={slideDir} />

        <div className="layers" id="layers">
          {transition && (
            <LookLayer
              key={`old-${transition.from}-${transition.id}`}
              look={LOOKS[transition.from]}
              isActive={false}
              layerRef={oldLayerRef}
              figRef={oldFigRef}
            />
          )}
          <LookLayer
            key={`cur-${currentIndex}`}
            look={activeLook}
            isActive={true}
            layerRef={activeLayerRef}
            figRef={activeFigRef}
            figInRef={activeFigInRef}
            onGeomUpdate={handleGeomUpdate}
          />
        </div>

        <div className="seam" ref={seamRef}>
          <span className="seam-label">
            0{(transition ? transition.to : currentIndex) + 1} — {seamLook.short}
          </span>
        </div>

        {children}
      </div>

      <HoldZoomLens
        open={lensOpen}
        pointer={lensPointer}
        imgSrc={activeLook.img}
        geom={activeGeomRef.current}
      />
    </>
  );
}
