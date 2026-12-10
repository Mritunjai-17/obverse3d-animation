import { useRef, useState } from 'react';
import { SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { LookData, LookItem, TagSide } from '@/types';
import { formatPrice } from '@/utils/format';

interface HotspotProps {
  look: LookData;
  item: LookItem;
  side: TagSide;
  shift: number;
  isOpen: boolean;
  onOpenChange: (id: string | null) => void;
}

export function Hotspot({
  look,
  item,
  side,
  shift,
  isOpen,
  onOpenChange,
}: HotspotProps) {
  const currency = useAppStore((s) => s.currency);
  const addToBag = useAppStore((s) => s.addToBag);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const tagRef = useRef<HTMLButtonElement>(null);
  const [squishSize, setSquishSize] = useState<string | null>(null);

  const handleSizeClick = (e: React.MouseEvent, sz: string) => {
    e.stopPropagation();
    setSquishSize(sz);
    setTimeout(() => setSquishSize(null), 200);
    addToBag(look, item, item.color, sz);
    launchFlyToBag(look, item, tagRef.current, triggerBagLandBump);
  };

  return (
    <div
      className={`spot${isOpen ? ' is-open' : ''}`}
      data-side={side}
      style={{
        left: `${item.x * 100}%`,
        top: `${item.y * 100}%`,
        '--shift': `${shift}px`,
      } as React.CSSProperties}
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch') return;
        onOpenChange(item.id);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return;
        onOpenChange(null);
      }}
    >
      <div className="spot-dot" />
      <div className="spot-leg" />
      <button
        ref={tagRef}
        type="button"
        className="spot-tag"
        data-spot-tag={item.id}
        data-cur="Quick view"
        onClick={() => openQuickView(look, item)}
      >
        <span className="spot-name">{item.name}</span>
        <span className="spot-price" data-usd={item.price}>
          {formatPrice(item.price, currency)}
        </span>
        <span className="spot-caret">▸</span>
        <div className="spot-sizes">
          {SIZES.map((sz) => (
            <span
              key={sz}
              role="button"
              tabIndex={0}
              className={`spot-size${squishSize === sz ? ' is-squish' : ''}`}
              data-cur={`Add ${sz}`}
              onClick={(e) => handleSizeClick(e, sz)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSizeClick(e as unknown as React.MouseEvent, sz);
                }
              }}
            >
              {sz}
            </span>
          ))}
        </div>
      </button>
    </div>
  );
}
