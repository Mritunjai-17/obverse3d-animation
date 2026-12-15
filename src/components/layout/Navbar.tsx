import { useEffect, useRef, useState } from 'react';
import { CURRENCIES, EXIT, OUT } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import type { CurrencyCode } from '@/types';

export function Navbar() {
  const view = useAppStore((s) => s.view);
  const currency = useAppStore((s) => s.currency);
  const bag = useAppStore((s) => s.bag);
  const isFullscreen = useAppStore((s) => s.isFullscreen);
  const introDone = useAppStore((s) => s.introDone);
  const activeDepartment = useAppStore((s) => s.activeDepartment);
  const setCurrency = useAppStore((s) => s.setCurrency);
  const openDepartment = useAppStore((s) => s.openDepartment);
  const goHome = useAppStore((s) => s.goHome);
  const openOverlay = useAppStore((s) => s.openOverlay);
  const toggleFullscreen = useAppStore((s) => s.toggleFullscreen);

  const actualBagCount = bag.reduce((sum, entry) => sum + entry.qty, 0);

  const [currMenuOpen, setCurrMenuOpen] = useState(false);
  const [displayedCode, setDisplayedCode] = useState<CurrencyCode>(currency);
  const [displayedBagCount, setDisplayedBagCount] = useState(actualBagCount);
  const [displayedFsLabel, setDisplayedFsLabel] = useState('Fullscreen');
  const [bagPulse, setBagPulse] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const currCodeRef = useRef<HTMLSpanElement>(null);
  const bagCountRef = useRef<HTMLSpanElement>(null);
  const fsLabelRef = useRef<HTMLSpanElement>(null);

  // Intro drop
  useEffect(() => {
    if (!introDone || !navRef.current) return;
    navRef.current.querySelectorAll<HTMLElement>('.nav-item > *').forEach((el, i) => {
      el.animate([{ transform: 'translateY(-120%)' }, { transform: 'translateY(0)' }], {
        duration: 800,
        delay: i * 50,
        easing: OUT,
        fill: 'both',
      });
    });
  }, [introDone]);

  // Close currency menu on outside click & track scroll
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('#currWrap')) {
        setCurrMenuOpen(false);
      }
    };
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    document.addEventListener('click', onDocClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onDocClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Roll currency code
  useEffect(() => {
    if (currency === displayedCode || !currCodeRef.current) return;
    const el = currCodeRef.current;
    const out = el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], {
      duration: 240,
      easing: EXIT,
      fill: 'forwards',
    });
    out.onfinish = () => {
      out.cancel();
      setDisplayedCode(currency);
      el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
        duration: 420,
        easing: OUT,
      });
    };
  }, [currency, displayedCode]);

  // Roll fullscreen label
  useEffect(() => {
    const target = isFullscreen ? 'Exit fullscreen' : 'Fullscreen';
    if (target === displayedFsLabel || !fsLabelRef.current) return;
    const el = fsLabelRef.current;
    const out = el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], {
      duration: 240,
      easing: EXIT,
      fill: 'forwards',
    });
    out.onfinish = () => {
      out.cancel();
      setDisplayedFsLabel(target);
      el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
        duration: 420,
        easing: OUT,
      });
    };
  }, [isFullscreen, displayedFsLabel]);

  // Roll bag count on landing or immediate qty change
  const rollBagCount = (nextCount: number) => {
    const el = bagCountRef.current;
    if (!el) {
      setDisplayedBagCount(nextCount);
      return;
    }
    setBagPulse(true);
    setTimeout(() => setBagPulse(false), 380);
    const out = el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], {
      duration: 280,
      easing: EXIT,
      fill: 'forwards',
    });
    out.onfinish = () => {
      out.cancel();
      setDisplayedBagCount(nextCount);
      el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
        duration: 520,
        easing: OUT,
      });
    };
  };

  useEffect(() => {
    const onLand = () => {
      const count = useAppStore
        .getState()
        .bag.reduce((sum, entry) => sum + entry.qty, 0);
      rollBagCount(count);
    };
    window.addEventListener('obverse:bag-land', onLand);
    return () => window.removeEventListener('obverse:bag-land', onLand);
  }, []);

  const bagBumpTick = useAppStore((s) => s.bagBumpTick);
  useEffect(() => {
    if (bagBumpTick === 0) return;
    rollBagCount(actualBagCount);
  }, [bagBumpTick, actualBagCount]);

  return (
    <header
      className={`nav${isScrolled && !isFullscreen ? ' is-scrolled' : ''}${
        introDone ? '' : ' is-preintro'
      }`}
      ref={navRef}
    >
      <div className="nav-item logo-box">
        <button
          type="button"
          className="logo"
          data-cur="Home"
          onClick={() => goHome()}
        >
          OBVERSE
        </button>
      </div>

      <div className="nav-item">
        <button
          type="button"
          className="icon-btn"
          id="btnIndex"
          data-cur="Index"
          aria-label="Index"
          onClick={() => openOverlay('index')}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor">
            <circle cx="1.5" cy="1.5" r="1.2" />
            <circle cx="6.5" cy="1.5" r="1.2" />
            <circle cx="11.5" cy="1.5" r="1.2" />
            <circle cx="1.5" cy="6.5" r="1.2" />
            <circle cx="6.5" cy="6.5" r="1.2" />
            <circle cx="11.5" cy="6.5" r="1.2" />
            <circle cx="1.5" cy="11.5" r="1.2" />
            <circle cx="6.5" cy="11.5" r="1.2" />
            <circle cx="11.5" cy="11.5" r="1.2" />
          </svg>
        </button>
      </div>

      <div className="nav-item nav-search">
        <button
          type="button"
          className="icon-btn"
          id="btnSearch"
          data-cur="Search"
          aria-label="Search"
          onClick={() => openOverlay('search')}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <circle cx="6" cy="6" r="4.5" />
            <path d="M9.5 9.5L13 13" />
          </svg>
        </button>
      </div>

      <div className="nav-item nav-fs-wrap">
        <button
          type="button"
          className="tlink"
          id="btnFs"
          data-cur="Focus"
          onClick={() => {
            if (view !== 'home') {
              goHome();
              setTimeout(() => toggleFullscreen(), 80);
              return;
            }
            if (!isFullscreen && window.scrollY > 0) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            toggleFullscreen();
          }}
        >
          <span className="fs-label-mask">
            <span ref={fsLabelRef}>{displayedFsLabel}</span>
          </span>
        </button>
      </div>

      <nav className="nav-depts" aria-label="Departments">
        {(
          [
            ['MEN', 'Men'],
            ['WOMEN', 'Women'],
            ['KIDS', 'Kids'],
          ] as const
        ).map(([dept, label]) => (
          <div key={dept} className="nav-item">
            <button
              type="button"
              className="tlink"
              data-cur={label}
              style={{
                color:
                  view === 'department' && activeDepartment === dept
                    ? 'var(--blue-text)'
                    : undefined,
              }}
              onClick={() => openDepartment(dept)}
            >
              {label}
            </button>
          </div>
        ))}
        <div className="nav-item">
          <button
            type="button"
            className="tlink"
            data-cur="AI Match"
            onClick={() => openOverlay('style')}
          >
            Style Match
          </button>
        </div>
      </nav>

      <div className="nav-right">
        <div className="nav-item" style={{ overflow: 'visible' }}>
          <div className={`curr-wrap${currMenuOpen ? ' is-open' : ''}`} id="currWrap">
            <button
              type="button"
              className="curr-btn tlink"
              id="currBtn"
              data-cur="Currency"
              onClick={(e) => {
                e.stopPropagation();
                setCurrMenuOpen((v) => !v);
              }}
            >
              <span className="curr-code-mask">
                <span ref={currCodeRef}>{displayedCode}</span>
              </span>
              <span className="curr-caret">▾</span>
            </button>
            <div className="curr-menu">
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`curr-opt${currency === code ? ' is-active' : ''}`}
                  onClick={() => {
                    setCurrMenuOpen(false);
                    setCurrency(code);
                  }}
                >
                  <span>{code}</span>
                  <span>{CURRENCIES[code].sym}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="nav-item nav-account">
          <button
            type="button"
            className="tlink"
            data-cur="Account"
            onClick={() => openOverlay('account')}
          >
            Account
          </button>
        </div>

        <div className="nav-item">
          <button
            type="button"
            className="bag-btn tlink"
            id="btnBag"
            data-cur="Bag"
            onClick={() => openOverlay('bag')}
          >
            <span className={`bag-word${bagPulse ? ' is-pulse' : ''}`}>Bag</span>
            <span>
              (
              <span className="bag-count-mask">
                <span ref={bagCountRef}>{displayedBagCount}</span>
              </span>
              )
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
