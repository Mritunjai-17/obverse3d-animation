import { useEffect, useState } from 'react';
import { EXIT, LOOKS } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

function preloadAllLooks(): Promise<void> {
  return Promise.all(
    LOOKS.map(
      (look) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = look.img;
          setTimeout(resolve, 6000);
        })
    )
  ).then(() => undefined);
}

export function LoaderIntro() {
  const recMode = useAppStore((s) => s.recMode);
  const setIntroDone = useAppStore((s) => s.setIntroDone);

  const [count, setCount] = useState('000');
  const [done, setDone] = useState(false);
  const [entered, setEntered] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let tExit: ReturnType<typeof setTimeout> | undefined;
    let tIntro: ReturnType<typeof setTimeout> | undefined;

    if (recMode) {
      document.body.classList.add('rec');
      preloadAllLooks();
      setDone(true);
      setIntroDone();
      return;
    }

    const enterRaf = requestAnimationFrame(() => {
      if (!cancelled) setEntered(true);
    });

    const imgPromise = preloadAllLooks();
    const t0 = performance.now();
    const minDur = 1100;

    const tick = (now: number) => {
      if (cancelled) return;
      const p = Math.min(1, (now - t0) / minDur);
      setCount(String(Math.round(p * 100)).padStart(3, '0'));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        imgPromise.then(() => {
          if (cancelled) return;
          setExiting(true);
          tExit = setTimeout(() => {
            if (cancelled) return;
            setDone(true);
            tIntro = setTimeout(() => {
              if (!cancelled) setIntroDone();
            }, 450);
          }, 320);
        });
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(enterRaf);
      cancelAnimationFrame(raf);
      clearTimeout(tExit);
      clearTimeout(tIntro);
    };
  }, [recMode, setIntroDone]);

  if (recMode) return null;

  return (
    <div className={`loader${done ? ' is-done' : ''}`}>
      <div className="loader-word">
        {[...'OBVERSE'].map((ch, i) => (
          <span key={i}>
            <i
              style={{
                transitionDelay: exiting ? `${i * 22}ms` : `${i * 45}ms`,
                transitionDuration: exiting ? '480ms' : '800ms',
                transitionTimingFunction: exiting ? EXIT : undefined,
                transform: exiting
                  ? 'translateY(-110%)'
                  : entered
                  ? 'translateY(0)'
                  : 'translateY(110%)',
              }}
            >
              {ch}
            </i>
          </span>
        ))}
      </div>
      <div className="loader-count">{count}</div>
    </div>
  );
}
