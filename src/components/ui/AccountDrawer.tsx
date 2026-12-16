import { useRef, useState, type FormEvent } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES } from '@/constants/config';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

type AccountTab = 'profile' | 'saved' | 'orders';

export function AccountDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const profile = useAppStore((s) => s.profile);
  const wishlist = useAppStore((s) => s.wishlist);
  const orders = useAppStore((s) => s.orders);
  const currency = useAppStore((s) => s.currency);
  const apiConnected = useAppStore((s) => s.apiConnected);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const signInClient = useAppStore((s) => s.signInClient);
  const signOutClient = useAppStore((s) => s.signOutClient);
  const reorderOrder = useAppStore((s) => s.reorderOrder);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const toggleWishlist = useAppStore((s) => s.toggleWishlist);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<AccountTab>('profile');
  const [authEmail, setAuthEmail] = useState(profile.email || '');
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [preferredSize, setPreferredSize] = useState(profile.preferredSize);
  const [address, setAddress] = useState(profile.address);
  const [city, setCity] = useState(profile.city);

  const drawerRef = useRef<HTMLElement>(null);
  const isOpen = activeOverlay === 'account';
  useFocusTrap(drawerRef, isOpen);
  const savedEntries = ALL_ARCHIVE_ENTRIES.filter((e) =>
    wishlist.includes(e.item.id)
  );

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authEmail.includes('@')) {
      showToast('Enter a valid email to sign in');
      return;
    }
    await signInClient(authEmail, name === 'Guest Client' ? undefined : name);
    setEmail(authEmail.trim().toLowerCase());
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateProfile({ name, email, preferredSize, address, city });
    showToast('Profile preferences saved');
  };

  return (
    <section
      ref={drawerRef}
      role="dialog"
      aria-modal={isOpen}
      className={`drawer${isOpen ? ' is-open' : ''}`}
      aria-label="Account"
    >
      <div className="drawer-head">
        <div className="drawer-tabs">
          <button
            type="button"
            className={`drawer-tab${tab === 'profile' ? ' is-active' : ''}`}
            onClick={() => setTab('profile')}
          >
            Profile
          </button>
          <button
            type="button"
            className={`drawer-tab${tab === 'saved' ? ' is-active' : ''}`}
            onClick={() => setTab('saved')}
          >
            Saved ({savedEntries.length})
          </button>
          <button
            type="button"
            className={`drawer-tab${tab === 'orders' ? ' is-active' : ''}`}
            onClick={() => setTab('orders')}
          >
            Orders ({orders.length})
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

      <div className="drawer-body">
        {tab === 'profile' && (
          <>
            <div className="account-status-card">
              <div>
                <div className="sec-kicker">
                  {profile.signedIn ? `Signed In · ${profile.clientId || 'Member'}` : 'Guest Session'}
                </div>
                <div style={{ fontSize: '13px', marginTop: '4px', fontWeight: 500 }}>
                  {profile.signedIn ? profile.email : 'Sign in to sync profile & orders'}
                </div>
                <div className="bag-meta" style={{ marginTop: '4px' }}>
                  Storage: {apiConnected ? 'OBVERSE API Connected' : 'Local Browser Sync'}
                </div>
              </div>
              {profile.signedIn && (
                <button
                  type="button"
                  className="filter-pill"
                  onClick={signOutClient}
                >
                  Sign Out
                </button>
              )}
            </div>

            {!profile.signedIn && (
              <form className="promo-form" onSubmit={handleSignIn} style={{ marginBottom: '18px' }}>
                <input
                  type="email"
                  className="drawer-input"
                  placeholder="Enter email for instant access"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                />
                <button type="submit" className="filter-pill is-active">
                  Sign In
                </button>
              </form>
            )}

            <form className="checkout-form" onSubmit={handleSave}>
              <div className="sec-kicker" style={{ marginBottom: '6px' }}>
                Client Profile &amp; Fit
              </div>
            <input
              className="drawer-input"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="email"
              className="drawer-input"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="sec-kicker" style={{ marginTop: '12px', marginBottom: '6px' }}>
              Preferred Size
            </div>
            <div className="filter-row">
              {['XS', 'S', 'M', 'L', 'XL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`filter-pill${preferredSize === sz ? ' is-active' : ''}`}
                  onClick={() => setPreferredSize(sz)}
                >
                  {sz}
                </button>
              ))}
            </div>
            <div className="sec-kicker" style={{ marginTop: '12px', marginBottom: '6px' }}>
              Default Delivery Address
            </div>
            <input
              className="drawer-input"
              placeholder="Street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <input
              className="drawer-input"
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <button type="submit" className="checkout-btn" style={{ marginTop: '12px' }}>
              Save Profile →
            </button>
            </form>
          </>
        )}

        {tab === 'saved' && (
          <>
            {savedEntries.length === 0 ? (
              <p className="bag-empty">
                No saved garments yet. Tap the heart button on any product card to save it.
              </p>
            ) : (
              savedEntries.map(({ look, item }) => (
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
                        onClick={() => openQuickView(look, item)}
                      >
                        Inspect →
                      </button>
                    </div>
                  </div>
                  <div className="bag-right">
                    <span className="bag-line-price">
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
              ))
            )}
          </>
        )}

        {tab === 'orders' && (
          <>
            {orders.length === 0 ? (
              <p className="bag-empty">
                No orders placed yet. Add garments to your Bag and complete checkout to track orders here.
              </p>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-top">
                    <strong>{order.id}</strong>
                    <span className="bag-line-price">
                      {formatPrice(order.totalUsd, currency)}
                    </span>
                  </div>
                  <div className="bag-meta">
                    {order.createdAt} · {order.city} ·{' '}
                    {order.method === 'express' ? 'Express' : 'Standard'} ·{' '}
                    {order.status || 'Confirmed'}
                  </div>
                  <div className="order-items-list">
                    {order.items.map((it) => (
                      <span key={`${it.item.id}-${it.size}`}>
                        {it.qty}× {it.item.name} ({it.size})
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="tlink"
                    style={{ fontSize: '11.5px', marginTop: '10px' }}
                    onClick={() => reorderOrder(order)}
                  >
                    Reorder to Bag →
                  </button>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </section>
  );
}
