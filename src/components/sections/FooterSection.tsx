import { useState, type FormEvent } from 'react';
import { ALL_ARCHIVE_ENTRIES, CURRENCIES } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import type { CurrencyCode, Department } from '@/types';

export function FooterSection() {
  const currency = useAppStore((s) => s.currency);
  const setCurrency = useAppStore((s) => s.setCurrency);
  const openDepartment = useAppStore((s) => s.openDepartment);
  const goHome = useAppStore((s) => s.goHome);
  const openOverlay = useAppStore((s) => s.openOverlay);
  const showToast = useAppStore((s) => s.showToast);

  const [email, setEmail] = useState('');

  const jumpDepartment = (dept: Department) => {
    openDepartment(dept);
  };

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setEmail('');
    showToast('Subscribed — OBVERSE Dispatch');
  };

  return (
    <footer className="site-footer" aria-label="Footer">
      <div className="footer-top">
        <div>
          <div className="footer-label">OBVERSE Studio</div>
          <p className="footer-about">
            Independent technical apparel archive presenting seasonal capsule
            collaborations in protective outerwear, articulated trousers, and field
            footwear.
          </p>
        </div>

        <div>
          <div className="footer-label">Navigation</div>
          <div className="footer-links">
            <button
              type="button"
              className="tlink"
              onClick={() => goHome()}
            >
              Lookbook Hero
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => jumpDepartment('MEN')}
            >
              Men Collection
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => jumpDepartment('WOMEN')}
            >
              Women Collection
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => jumpDepartment('KIDS')}
            >
              Kids Collection
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => goHome('story')}
            >
              Material Story ({ALL_ARCHIVE_ENTRIES.length} pcs)
            </button>
          </div>
        </div>

        <div>
          <div className="footer-label">Tools &amp; Currency</div>
          <div className="footer-links">
            <button
              type="button"
              className="tlink"
              onClick={() => openOverlay('style')}
            >
              AI Style Match
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => openOverlay('account')}
            >
              Account &amp; Orders
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => openOverlay('index')}
            >
              Collab Index
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => openOverlay('search')}
            >
              Search Archive
            </button>
            <button
              type="button"
              className="tlink"
              onClick={() => openOverlay('bag')}
            >
              Shopping Bag
            </button>
            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className="tlink"
                  style={{ opacity: currency === c ? 1 : 0.45 }}
                  onClick={() => setCurrency(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="footer-label">Dispatch</div>
          <form className="footer-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              className="footer-input"
              placeholder="Email for AW26 / SS27 drops"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="footer-submit">
              Join →
            </button>
          </form>
        </div>
      </div>

      <div className="footer-word">OBVERSE</div>

      <div className="footer-bottom">
        <span>AW26 / SS27 ARCHIVE</span>
        <span>ZURICH — TOKYO — LONDON</span>
        <span>© OBVERSE TECHNICAL APPAREL</span>
      </div>
    </footer>
  );
}
