import { useEffect, useState } from 'react';
import { Hotspot } from '@/canvas/models/Hotspot';
import { EXIT, OUT } from '@/constants/config';
import { useViewportSize } from '@/hooks/useViewportSize';
import type { FigureGeometry, LookData } from '@/types';
import { computeFigureGeometry, computeSpotPlacement } from '@/utils/format';

interface LookLayerProps {
  look: LookData;
  isActive: boolean;
  layerRef?: React.RefObject<HTMLDivElement | null>;
  figRef?: React.RefObject<HTMLDivElement | null>;
  figInRef?: React.RefObject<HTMLDivElement | null>;
  onGeomUpdate?: (geom: FigureGeometry) => void;
}

export function LookLayer({
  look,
  isActive,
  layerRef,
  figRef,
  figInRef,
  onGeomUpdate,
}: LookLayerProps) {
  const { vw, vh } = useViewportSize();
  const [openSpotId, setOpenSpotId] = useState<string | null>(null);

  const geom = computeFigureGeometry(look, vw, vh);
  const [x0, y0, x1, y1] = look.box;

  useEffect(() => {
    if (isActive && onGeomUpdate) {
      onGeomUpdate(geom);
    }
  }, [isActive, geom.imgLeft, geom.imgTop, geom.imgW, geom.imgH, onGeomUpdate]);

  return (
    <div
      ref={layerRef}
      className={`layer${isActive ? ' is-active' : ''}`}
      data-look-id={look.id}
    >
      <div className="fig" ref={figRef}>
        <div
          className="fig-in"
          ref={figInRef}
          style={{
            left: `${geom.imgLeft}px`,
            top: `${geom.imgTop}px`,
            width: `${geom.imgW}px`,
            height: `${geom.imgH}px`,
          }}
        >
          <div
            className="fig-shadow"
            style={{
              left: `${geom.shadowLeft}px`,
              top: `${geom.shadowTop}px`,
              width: `${geom.shadowW}px`,
              height: `${geom.shadowH}px`,
            }}
          />
          <img src={look.img} alt={look.collab} draggable={false} />
          <div
            className="hit"
            data-cur="Hold · Zoom"
            style={{
              left: `${x0 * 100}%`,
              top: `${y0 * 100}%`,
              width: `${(x1 - x0) * 100}%`,
              height: `${(y1 - y0) * 100}%`,
            }}
          />
          {look.items.map((item) => {
            const { side, shift } = computeSpotPlacement(item, geom, vw);
            return (
              <Hotspot
                key={item.id}
                look={look}
                item={item}
                side={side}
                shift={shift}
                isOpen={openSpotId === item.id}
                onOpenChange={setOpenSpotId}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function animateSpotsIn(layer: HTMLElement) {
  layer.querySelectorAll<HTMLElement>('.spot').forEach((spot, i) => {
    const base = i * 140;
    const side = spot.dataset.side || 'left';
    const dot = spot.querySelector<HTMLElement>('.spot-dot');
    const leg = spot.querySelector<HTMLElement>('.spot-leg');
    const tag = spot.querySelector<HTMLElement>('.spot-tag');
    const name = spot.querySelector<HTMLElement>('.spot-name');
    const price = spot.querySelector<HTMLElement>('.spot-price');

    dot?.animate(
      [
        { transform: 'scale(0)' },
        { transform: 'scale(1.25)', offset: 0.6 },
        { transform: 'scale(1)' },
      ],
      { duration: 620, delay: base, easing: OUT, fill: 'both' }
    );
    leg?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: 500,
      delay: base + 180,
      easing: OUT,
      fill: 'both',
    });

    const clipStart = side === 'left' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    tag?.animate([{ clipPath: clipStart }, { clipPath: 'inset(0 0 0 0)' }], {
      duration: 800,
      delay: base + 320,
      easing: OUT,
      fill: 'both',
    });

    const dx = side === 'left' ? 14 : -14;
    name?.animate(
      [
        { transform: `translateX(${dx}px)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 900, delay: base + 380, easing: OUT, fill: 'both' }
    );
    price?.animate(
      [
        { transform: `translateX(${dx}px)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 900, delay: base + 440, easing: OUT, fill: 'both' }
    );
  });
}

export function animateSpotsOut(layer: HTMLElement) {
  layer.querySelectorAll<HTMLElement>('.spot').forEach((spot) => {
    spot.classList.remove('is-open');
    const side = spot.dataset.side || 'left';
    const dot = spot.querySelector<HTMLElement>('.spot-dot');
    const leg = spot.querySelector<HTMLElement>('.spot-leg');
    const tag = spot.querySelector<HTMLElement>('.spot-tag');
    const clipEnd = side === 'left' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';

    tag?.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: clipEnd }], {
      duration: 320,
      easing: EXIT,
      fill: 'forwards',
    });
    leg?.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: 280,
      delay: 80,
      easing: EXIT,
      fill: 'forwards',
    });
    dot?.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], {
      duration: 260,
      delay: 140,
      easing: EXIT,
      fill: 'forwards',
    });
  });
}
