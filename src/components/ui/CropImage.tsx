import { useState } from 'react';
import type { LookData, LookItem } from '@/types';

interface CropImageProps {
  look: LookData;
  item: LookItem;
  multiplier?: number;
  preferPackshot?: boolean;
}

export function CropImage({
  look,
  item,
  multiplier = 1,
  preferPackshot = true,
}: CropImageProps) {
  const [loaded, setLoaded] = useState(false);

  if (preferPackshot && item.tryOn?.packshot) {
    const { sheet, sheetSize, x, y, w, h } = item.tryOn.packshot;
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'grid',
          placeItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'relative',
            aspectRatio: `${w} / ${h}`,
            width: '82%',
            maxHeight: '86%',
            overflow: 'hidden',
          }}
        >
          <img
            src={sheet}
            alt={item.name}
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`crop-reveal${loaded ? ' is-loaded' : ''}`}
            style={{
              position: 'absolute',
              left: `${(-x / w) * 100}%`,
              top: `${(-y / h) * 100}%`,
              width: `${(sheetSize / w) * 100}%`,
              height: `${(sheetSize / h) * 100}%`,
              maxWidth: 'none',
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
    );
  }

  const src = item.img || look.img;
  const isStandalone = !!item.img;

  if (isStandalone) {
    return (
      <>
        {!loaded && <span className="crop-shimmer" aria-hidden="true" />}
        <img
          className={`crop-img crop-img-studio crop-reveal${loaded ? ' is-loaded' : ''}`}
          src={src}
          alt={item.name}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          style={{
            width: '100%',
            height: '100%',
            left: 0,
            top: 0,
            objectFit: 'cover',
            transform: multiplier > 1 ? `scale(${multiplier})` : undefined,
          }}
        />
      </>
    );
  }

  return (
    <>
      {!loaded && <span className="crop-shimmer" aria-hidden="true" />}
      <img
        className={`crop-img crop-reveal${loaded ? ' is-loaded' : ''}`}
        src={src}
        alt={item.name}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        style={{
          width: `${item.z * multiplier * 100}%`,
          transform: `translate(${-item.x * 100}%, ${-item.y * 100}%)`,
        }}
      />
    </>
  );
}
