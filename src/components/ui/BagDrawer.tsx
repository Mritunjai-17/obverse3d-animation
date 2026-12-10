import { useEffect, useRef, useState } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

export function BagDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const bag = useAppStore((s) => s.bag);
  const currency = useAppStore((s) => s.currency);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const updateBagQty = useAppStore((s) => s.updateBagQty);
  const removeBagItem = useAppStore((s) => s.removeBagItem);
  const showToast = useAppStore((s) => s.showToast);

  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const isOpen = activeOverlay === 'bag';
  const count = bag.reduce((sum, entry) => sum + entry.qty, 0);
  const subtotalUsd = bag.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
  const shipUsd = subtotalUsd > 500 ? 0 : 25;
  const totalUsd = subtotalUsd + shipUsd;

  useEffect(() => {
    if (!isOpen || !bodyRef.current) return;
    const rows = bodyRef.current.querySelectorAll<HTMLElement>('.bag-row');
    rows.forEach((row, i) => {
      row.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], {
        duration: 580,
        delay: i * 70,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [isOpen]);

  const handleRemove = (idx: number, key: string, el: HTMLElement | null) => {
    if (el) el.style.height = `${el.offsetHeight}px`;
    requestAnimationFrame(() => setRemovingKey(key));
    setTimeout(() => {
      setRemovingKey(null);
      removeBagItem(idx);
    }, 420);
  };

  return (
    <section className={`drawer${isOpen ? ' is-open' : ''}`} aria-label="Shopping bag">
      <div className="drawer-head">
        <span>Bag ({count})</span>
        <button
          type="button"
          className="close-btn"
          aria-label="Close"
          onClick={closeOverlays}
        >
          ×
        </button>
      </div>

      <div className="drawer-body" ref={bodyRef}>
        {bag.length === 0 ? (
          <p className="bag-empty">
            Your bag is empty. Hover a hotspot and tap a size to add.
          </p>
        ) : (
          bag.map((entry, idx) => {
            const key = `${entry.item.id}-${entry.color}-${entry.size}`;
            const lineUsd = entry.item.price * entry.qty;
            return (
              <div
                key={key}
                className={`bag-row${removingKey === key ? ' is-removing' : ''}`}
              >
                <div className="bag-thumb">
                  <CropImage look={entry.look} item={entry.item} multiplier={0.8} />
                </div>
                <div className="bag-info">
                  <div className="bag-name">{entry.item.name}</div>
                  <div className="bag-meta">
                    {entry.look.collab} · {entry.color} · {entry.size}
                  </div>
                  <div className="bag-actions">
                    <div className="qty-ctrl">
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label="Decrease"
                        onClick={(e) => {
                          if (entry.qty === 1) {
                            handleRemove(
                              idx,
                              key,
                              (e.currentTarget as HTMLElement).closest('.bag-row')
                            );
                          } else {
                            updateBagQty(idx, -1);
                          }
                        }}
                      >
                        −
                      </button>
                      <span>{entry.qty}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label="Increase"
                        onClick={() => updateBagQty(idx, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                <div className="bag-right">
                  <span className="bag-line-price" data-usd={lineUsd}>
                    {formatPrice(lineUsd, currency)}
                  </span>
                  <button
                    type="button"
                    className="bag-remove"
                    onClick={(e) =>
                      handleRemove(
                        idx,
                        key,
                        (e.currentTarget as HTMLElement).closest('.bag-row')
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {bag.length > 0 && (
        <div className="bag-foot">
          <div className="bag-sum-row">
            <span>Subtotal</span>
            <span data-usd={subtotalUsd}>{formatPrice(subtotalUsd, currency)}</span>
          </div>
          <div className="bag-sum-row">
            <span>Shipping</span>
            <span>{shipUsd === 0 ? 'Free' : formatPrice(shipUsd, currency)}</span>
          </div>
          <div className="bag-sum-row total">
            <span>Total</span>
            <span data-usd={totalUsd}>{formatPrice(totalUsd, currency)}</span>
          </div>
          <button
            type="button"
            className="checkout-btn"
            onClick={() => showToast('Demo store — checkout is disabled')}
          >
            Checkout →
          </button>
        </div>
      )}
    </section>
  );
}
