import { useEffect, useState } from 'react';
import type { FigureGeometry } from '@/types';

interface HoldZoomLensProps {
  open: boolean;
  pointer: { x: number; y: number };
  imgSrc: string;
  geom: FigureGeometry | null;
}

export function HoldZoomLens({ open, pointer, imgSrc, geom }: HoldZoomLensProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const t = setTimeout(() => setMounted(false), 350);
    return () => clearTimeout(t);
  }, [open]);

  if (!mounted || !geom) return null;

  const z = 2.4;
  const rx = (pointer.x - geom.imgLeft) / geom.imgW;
  const ry = (pointer.y - geom.imgTop) / geom.imgH;
  const lw = geom.imgW * z;
  const lh = geom.imgH * z;

  return (
    <div
      className={`lens is-active${visible ? ' is-open' : ''}`}
      style={{ transform: `translate3d(${pointer.x}px, ${pointer.y}px, 0)` }}
    >
      <div className="lens-inner">
        <img
          src={imgSrc}
          alt=""
          style={{
            width: `${lw}px`,
            height: `${lh}px`,
            transform: `translate3d(${115 - rx * lw}px, ${115 - ry * lh}px, 0)`,
          }}
        />
        <span className="lens-chip">2.4×</span>
      </div>
    </div>
  );
}
