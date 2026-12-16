import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, OUT } from '@/constants/config';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { OrderRecord } from '@/types';
import { formatPrice } from '@/utils/format';

type DrawerTab = 'bag' | 'saved';
type BagStep = 'items' | 'checkout' | 'confirmed';

export function BagDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const bag = useAppStore((s) => s.bag);
  const wishlist = useAppStore((s) => s.wishlist);
  const currency = useAppStore((s) => s.currency);
  const profile = useAppStore((s) => s.profile);
  const promoCode = useAppStore((s) => s.promoCode);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const openOverlay = useAppStore((s) => s.openOverlay);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const updateBagQty = useAppStore((s) => s.updateBagQty);
  const removeBagItem = useAppStore((s) => s.removeBagItem);
  const addToBag = useAppStore((s) => s.addToBag);
  const toggleWishlist = useAppStore((s) => s.toggleWishlist);
  const setPromoCode = useAppStore((s) => s.setPromoCode);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const placeOrder = useAppStore((s) => s.placeOrder);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<DrawerTab>('bag');
  const [step, setStep] = useState<BagStep>('items');
  const [promoInput, setPromoInput] = useState(promoCode);
  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  const [name, setName] = useState(profile.name === 'Guest Client' ? '' : profile.name);
  const [email, setEmail] = useState(profile.email);
  const [address, setAddress] = useState(profile.address);
  const [city, setCity] = useState(profile.city);
  const [postal, setPostal] = useState(profile.postal);
  const [method, setMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'apple'>('card');

  const bodyRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  const isOpen = activeOverlay === 'bag';
  useFocusTrap(drawerRef, isOpen);
  const count = bag.reduce((sum, entry) => sum + entry.qty, 0);
  const subtotalUsd = bag.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);

  const normalizedPromo = promoCode.trim().toUpperCase();
  const discountUsd =
    normalizedPromo === 'OBVERSE10'
      ? Math.round(subtotalUsd * 0.1)
      : normalizedPromo === 'AW26' && subtotalUsd >= 150
      ? 40
      : 0;

  const baseShip = subtotalUsd - discountUsd > 500 ? 0 : 25;
  const shipUsd = method === 'express' ? 45 : baseShip;
  const totalUsd = Math.max(0, subtotalUsd - discountUsd + shipUsd);

  const savedEntries = ALL_ARCHIVE_ENTRIES.filter((e) =>
    wishlist.includes(e.item.id)
  );

  useEffect(() => {
    if (!isOpen) return;
    setStep('items');
    setName(profile.name === 'Guest Client' ? '' : profile.name);
    setEmail(profile.email);
    setAddress(profile.address);
    setCity(profile.city);
    setPostal(profile.postal);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || tab !== 'bag' || step !== 'items' || !bodyRef.current) return;
    const rows = bodyRef.current.querySelectorAll<HTMLElement>('.bag-row');
    rows.forEach((row, i) => {
      row.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], {
        duration: 580,
        delay: i * 70,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [isOpen, tab, step]);

  const handleRemove = (idx: number, key: string, el: HTMLElement | null) => {
    if (el) el.style.height = `${el.offsetHeight}px`;
    requestAnimationFrame(() => setRemovingKey(key));
    setTimeout(() => {
      setRemovingKey(null);
      removeBagItem(idx);
    }, 420);
  };

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoCode('');
      return;
    }
    if (code === 'OBVERSE10' || code === 'AW26') {
      setPromoCode(code);
      showToast(`Promo applied — ${code}`);
    } else {
      showToast('Try OBVERSE10 (10% off) or AW26 ($40 off)');
    }
  };

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !address.trim() || !city.trim()) {
      showToast('Complete shipping fields to place order');
      return;
    }
    updateProfile({ name, email, address, city, postal });
    const order = placeOrder({
      method,
      paymentMethod,
      recipient: name,
      city,
      discountUsd,
      shippingUsd: shipUsd,
    });
    setLastOrder(order);
    setStep('confirmed');
    showToast(`Order confirmed — ${order.id}`);
  };

  return (
    <section
      ref={drawerRef}
      role="dialog"
      aria-modal={isOpen}
      className={`drawer${isOpen ? ' is-open' : ''}`}
      aria-label="Shopping bag"
    >
      <div className="drawer-head">
        <div className="drawer-tabs">
          <button
            type="button"
            className={`drawer-tab${tab === 'bag' ? ' is-active' : ''}`}
            onClick={() => setTab('bag')}
          >
            Bag ({count})
          </button>
          <button
            type="button"
            className={`drawer-tab${tab === 'saved' ? ' is-active' : ''}`}
            onClick={() => setTab('saved')}
          >
            Saved ({savedEntries.length})
          </button>
        </div>
        <button
          type="button"
          className="close-btn"
          aria-label="Close"
          onClick={closeOverlays}
        >
          ×
        </button>
      </div>

      {tab === 'saved' ? (
        <div className="drawer-body">
          {savedEntries.length === 0 ? (
            <p className="bag-empty">
              No saved pieces yet. Tap the heart icon on any garment to save it here.
            </p>
          ) : (
            savedEntries.map(({ look, item }) => {
              const defSize = (item.sizes && item.sizes[1]) || item.sizes?.[0] || 'M';
              return (
                <div key={item.id} className="bag-row">
                  <button
                    type="button"
                    className="bag-thumb"
                    onClick={() => openQuickView(look, item)}
                  >
                    <CropImage look={look} item={item} multiplier={0.8} />
                  </button>
                  <div className="bag-info">
                    <button
                      type="button"
                      className="bag-name"
                      style={{ textAlign: 'left' }}
                      onClick={() => openQuickView(look, item)}
                    >
                      {item.name}
                    </button>
                    <div className="bag-meta">
                      {item.department ?? 'MEN'} · {item.color}
                    </div>
                    <div className="bag-actions">
                      <button
                        type="button"
                        className="tlink"
                        style={{ fontSize: '11.5px' }}
                        onClick={(e) => {
                          addToBag(look, item, item.color, defSize);
                          launchFlyToBag(look, item, e.currentTarget, triggerBagLandBump);
                        }}
                      >
                        Add ({defSize}) →
                      </button>
                    </div>
                  </div>
                  <div className="bag-right">
                    <span className="bag-line-price" data-usd={item.price}>
                      {formatPrice(item.price, currency)}
                    </span>
                    <button
                      type="button"
                      className="bag-remove"
                      onClick={() => toggleWishlist(item.id, item.name)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : step === 'confirmed' && lastOrder ? (
        <div className="drawer-body">
          <div className="checkout-confirm">
            <div className="sec-kicker">Order Confirmed</div>
            <h3 className="checkout-order-id">{lastOrder.id}</h3>
            <p className="qv-desc" style={{ marginTop: '8px' }}>
              Thank you, {lastOrder.recipient}. Your dispatch for {lastOrder.city} via{' '}
              {lastOrder.method === 'express' ? 'Express Courier' : 'Standard Shipping'} is
              saved in your Account order history.
            </p>
            <div className="checkout-summary-box">
              <div className="bag-sum-row">
                <span>Items</span>
                <span>{lastOrder.items.reduce((s, x) => s + x.qty, 0)}</span>
              </div>
              <div className="bag-sum-row total" style={{ marginBottom: 0 }}>
                <span>Total Paid</span>
                <span>{formatPrice(lastOrder.totalUsd, currency)}</span>
              </div>
            </div>
            <div style={{ display: 'grid', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                className="checkout-btn"
                onClick={() => openOverlay('account')}
              >
                View Order in Account →
              </button>
              <button
                type="button"
                className="qv-stage-shop-btn"
                onClick={() => {
                  setStep('items');
                  closeOverlays();
                }}
              >
                <span>Continue Browsing</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      ) : step === 'checkout' ? (
        <>
          <div className="drawer-body">
            <button
              type="button"
              className="tlink"
              style={{ marginBottom: '16px', fontSize: '12px' }}
              onClick={() => setStep('items')}
            >
              ← Back to Bag
            </button>
            <form id="checkoutForm" className="checkout-form" onSubmit={handlePlaceOrder}>
              <div className="sec-kicker" style={{ marginBottom: '8px' }}>
                Shipping Destination
              </div>
              <input
                className="drawer-input"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                type="email"
                className="drawer-input"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="drawer-input"
                placeholder="Street address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '10px' }}>
                <input
                  className="drawer-input"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <input
                  className="drawer-input"
                  placeholder="Postal"
                  value={postal}
                  onChange={(e) => setPostal(e.target.value)}
                />
              </div>

              <div className="sec-kicker" style={{ marginTop: '18px', marginBottom: '8px' }}>
                Delivery Speed
              </div>
              <div className="filter-row">
                <button
                  type="button"
                  className={`filter-pill${method === 'standard' ? ' is-active' : ''}`}
                  onClick={() => setMethod('standard')}
                >
                  Standard ({baseShip === 0 ? 'Free' : formatPrice(baseShip, currency)})
                </button>
                <button
                  type="button"
                  className={`filter-pill${method === 'express' ? ' is-active' : ''}`}
                  onClick={() => setMethod('express')}
                >
                  Express ({formatPrice(45, currency)})
                </button>
              </div>

              <div className="sec-kicker" style={{ marginTop: '18px', marginBottom: '8px' }}>
                Payment Method (Demo Checkout)
              </div>
              <div className="filter-row">
                {(
                  [
                    ['card', 'Card •••• 4242'],
                    ['upi', 'UPI Instant'],
                    ['apple', 'Apple Pay'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill${paymentMethod === key ? ' is-active' : ''}`}
                    onClick={() => setPaymentMethod(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="bag-meta" style={{ marginTop: '6px' }}>
                Simulated checkout for demo testing — stock counts update immediately.
              </p>
            </form>
          </div>
          <div className="bag-foot">
            <div className="bag-sum-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotalUsd, currency)}</span>
            </div>
            {discountUsd > 0 && (
              <div className="bag-sum-row" style={{ color: 'var(--blue-text)' }}>
                <span>Promo ({normalizedPromo})</span>
                <span>−{formatPrice(discountUsd, currency)}</span>
              </div>
            )}
            <div className="bag-sum-row">
              <span>Shipping</span>
              <span>{shipUsd === 0 ? 'Free' : formatPrice(shipUsd, currency)}</span>
            </div>
            <div className="bag-sum-row total">
              <span>Total</span>
              <span>{formatPrice(totalUsd, currency)}</span>
            </div>
            <button type="submit" form="checkoutForm" className="checkout-btn">
              Place Order →
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="drawer-body" ref={bodyRef}>
            {bag.length === 0 ? (
              <p className="bag-empty">
                Your bag is empty. Hover a hotspot or browse Men, Women, or Kids to add pieces.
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
              <form className="promo-form" onSubmit={handleApplyPromo}>
                <input
                  className="drawer-input"
                  placeholder="Promo code (OBVERSE10 or AW26)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button type="submit" className="filter-pill">
                  Apply
                </button>
              </form>
              <div className="bag-sum-row">
                <span>Subtotal</span>
                <span data-usd={subtotalUsd}>{formatPrice(subtotalUsd, currency)}</span>
              </div>
              {discountUsd > 0 && (
                <div className="bag-sum-row" style={{ color: 'var(--blue-text)' }}>
                  <span>Promo ({normalizedPromo})</span>
                  <span>−{formatPrice(discountUsd, currency)}</span>
                </div>
              )}
              <div className="bag-sum-row">
                <span>Shipping</span>
                <span>{baseShip === 0 ? 'Free' : formatPrice(baseShip, currency)}</span>
              </div>
              <div className="bag-sum-row total">
                <span>Total</span>
                <span data-usd={Math.max(0, subtotalUsd - discountUsd + baseShip)}>
                  {formatPrice(Math.max(0, subtotalUsd - discountUsd + baseShip), currency)}
                </span>
              </div>
              <button
                type="button"
                className="checkout-btn"
                onClick={() => setStep('checkout')}
              >
                Checkout →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
