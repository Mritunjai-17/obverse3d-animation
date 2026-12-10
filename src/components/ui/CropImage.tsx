import type { LookData, LookItem } from '@/types';

interface CropImageProps {
  look: LookData;
  item: LookItem;
  multiplier?: number;
}

export function CropImage({ look, item, multiplier = 1 }: CropImageProps) {
  const src = item.img || look.img;
  const isStandalone = !!item.img;

  if (isStandalone) {
    return (
      <img
        className="crop-img crop-img-studio"
        src={src}
        alt={item.name}
        style={{
          width: '100%',
          height: '100%',
          left: 0,
          top: 0,
          objectFit: 'cover',
          transform: multiplier > 1 ? `scale(${multiplier})` : undefined,
        }}
      />
    );
  }

  return (
    <img
      className="crop-img"
      src={src}
      alt={item.name}
      style={{
        width: `${item.z * multiplier * 100}%`,
        transform: `translate(${-item.x * 100}%, ${-item.y * 100}%)`,
      }}
    />
  );
}
