import { useEffect, useRef, useState } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { LOOKS, OUT, SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

export function QuickViewDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const qvState = useAppStore((s) => s.qvState);
  const currency = useAppStore((s) => s.currency);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const setQvColor = useAppStore((s) => s.setQvColor);
  const setQvSize = useAppStore((s) => s.setQvSize);
  const setQvAdded = useAppStore((s) => s.setQvAdded);
  const addToBag = useAppStore((s) => s.addToBag);

  const [flash, setFlash] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [activeSwatchIdx, setActiveSwatchIdx] = useState(0);

  const bodyRef = useRef<HTMLDivElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);

  const isOpen = activeOverlay === 'qv' && !!qvState;

  useEffect(() => {
    if (!isOpen || !qvState) return;
    setActiveSwatchIdx(0);
    setSizeError(false);

    cropRef.current?.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], {
      duration: 1400,
      easing: OUT,
    });

    const anims = bodyRef.current?.querySelectorAll<HTMLElement>('.qv-anim');
    anims?.forEach((el) => {
      el.classList.remove('is-in');
      el.style.transitionDelay = '0ms';
    });

    const raf = requestAnimationFrame(() => {
      anims?.forEach((el, i) => {
        el.style.transitionDelay = `${i * 45 + 120}ms`;
        el.classList.add('is-in');
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, qvState?.item.id]);

  if (!qvState) {
    return <section className="drawer" aria-label="Quick view" />;
  }

  const { look, item, color, size, added } = qvState;
  const lookIdx = LOOKS.indexOf(look);
  const formattedPrice = formatPrice(item.price, currency);
  const headerLabel =
    lookIdx >= 0
      ? `${look.collab} — 0${lookIdx + 1}/0${LOOKS.length}`
      : `${look.collab} — ${item.code}`;

  const handleSwatch = (idx: number) => {
    setActiveSwatchIdx(idx);
    setQvColor(idx === 0 ? item.color : `${item.color} Alt ${idx}`);
    setFlash(true);
    setTimeout(() => setFlash(false), 260);
  };

  const handleAdd = () => {
    if (!size) {
      setSizeError(true);
      setShakeTick((t) => t + 1);
      return;
    }
    setQvAdded(true);
    addToBag(look, item, color, size);
    launchFlyToBag(look, item, cropRef.current, triggerBagLandBump);
    setTimeout(() => setQvAdded(false), 1500);
  };

  return (
    <section className={`drawer${isOpen ? ' is-open' : ''}`} aria-label="Quick view">
      <div className="drawer-head">
        <span>{headerLabel}</span>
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
        <div className="qv-stage">
          <div className={`qv-crop${flash ? ' is-flash' : ''}`} ref={cropRef}>
            <div className="qv-pan">
              <CropImage look={look} item={item} multiplier={1} />
            </div>
          </div>
          <span className="qv-badge">DETAIL · 300%</span>
        </div>

        <div className="qv-anim">
          <div className="qv-code">
            {item.code} · {look.season}
          </div>
        </div>
        <div className="qv-anim">
          <h2 className="qv-name">{item.name}</h2>
        </div>
        <div className="qv-anim">
          <div className="qv-price" data-usd={item.price}>
            {formattedPrice}
          </div>
        </div>
        <div className="qv-anim">
          <p className="qv-desc">{item.desc}</p>
        </div>

        <div className="qv-anim">
          <div className="qv-row-head">
            <span>COLOUR</span>
            <span className="qv-row-val">{color}</span>
          </div>
          <div className="swatches">
            {item.swatches.map((hex, i) => (
              <button
                key={hex}
                type="button"
                className={`swatch${activeSwatchIdx === i ? ' is-active' : ''}`}
                style={{ background: hex }}
                aria-label={`Colour ${i + 1}`}
                onClick={() => handleSwatch(i)}
              />
            ))}
          </div>
        </div>

        <div className="qv-anim">
          <div className="qv-row-head">
            <span>SIZE</span>
            <span className={`qv-row-val${sizeError ? ' is-err' : ''}`}>
              {sizeError ? 'Select a size' : 'Size guide'}
            </span>
          </div>
          <div
            key={shakeTick}
            className={`size-grid${sizeError ? ' is-shake' : ''}`}
          >
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                className={`size-box${size === sz ? ' is-active' : ''}`}
                onClick={() => {
                  setQvSize(sz);
                  setSizeError(false);
                }}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="qv-anim">
          <button
            type="button"
            className={`qv-add${added ? ' is-added' : ''}`}
            onClick={handleAdd}
          >
            <span className="qv-add-fill" />
            <span className="qv-add-label">
              {added ? (
                'Added ✓'
              ) : (
                <>
                  Add to bag —{' '}
                  <span data-usd={item.price}>{formattedPrice}</span>
                </>
              )}
            </span>
          </button>
        </div>

        <div className="qv-anim">
          <div className="qv-accordions">
            <details>
              <summary>
                Composition <span>+</span>
              </summary>
              <p>
                3-layer technical ripstop nylon with DWR membrane, sealed internal seams and
                matte anodized hardware.
              </p>
            </details>
            <details>
              <summary>
                Fit &amp; care <span>+</span>
              </summary>
              <p>
                Relaxed architectural cut. Machine wash cold on gentle cycle or wipe clean;
                do not tumble dry.
              </p>
            </details>
            <details>
              <summary>
                Shipping <span>+</span>
              </summary>
              <p>
                Complimentary express courier on orders over $500. Dispatched within 24 hours
                with trackable returns.
              </p>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
