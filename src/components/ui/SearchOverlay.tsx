import { useEffect, useRef, useState } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, LOOKS, TRANSITION_MS } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

interface SearchOverlayProps {
  onGoToLook: (index: number) => void;
}

export function SearchOverlay({ onGoToLook }: SearchOverlayProps) {
  const view = useAppStore((s) => s.view);
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const currentIndex = useAppStore((s) => s.currentIndex);
  const currency = useAppStore((s) => s.currency);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const openQuickView = useAppStore((s) => s.openQuickView);

  const [query, setQuery] = useState('');
  const [revealKey, setRevealKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const isOpen = activeOverlay === 'search';

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? ALL_ARCHIVE_ENTRIES.filter(
        ({ look, item, department, category }) =>
          item.name.toLowerCase().includes(trimmed) ||
          item.color.toLowerCase().includes(trimmed) ||
          look.collab.toLowerCase().includes(trimmed) ||
          department.toLowerCase().includes(trimmed) ||
          category.toLowerCase().includes(trimmed) ||
          item.desc.toLowerCase().includes(trimmed)
      )
    : ALL_ARCHIVE_ENTRIES;

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setRevealKey((k) => k + 1);
    const t = setTimeout(() => inputRef.current?.focus(), 260);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !gridRef.current) return;
    const cards = gridRef.current.querySelectorAll<HTMLElement>('.search-card');
    cards.forEach((c) => c.classList.remove('is-in'));
    const raf = requestAnimationFrame(() => {
      cards.forEach((c, i) => {
        c.style.transitionDelay = `${i * 40}ms`;
        c.classList.add('is-in');
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, query, revealKey]);

  return (
    <section className={`search-ov${isOpen ? ' is-open' : ''}`} aria-label="Search archive">
      <div className="search-head">
        <span>Search the archive</span>
        <button
          type="button"
          className="close-btn"
          aria-label="Close"
          onClick={closeOverlays}
        >
          ×
        </button>
      </div>

      <div className="search-box">
        <input
          ref={inputRef}
          id="searchInput"
          className="search-input"
          type="text"
          placeholder="Trench, jeans, kurti, hoodie…"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="search-count">
        {trimmed
          ? `${matches.length} PIECES MATCHING "${query.trim().toUpperCase()}"`
          : `${ALL_ARCHIVE_ENTRIES.length} PIECES ACROSS ${LOOKS.length} LOOKS & STUDIO`}
      </div>

      <div className="search-grid" ref={gridRef}>
        {matches.map(({ look, lookIndex, item }) => (
          <button
            key={item.id}
            type="button"
            className="search-card"
            data-cur="Open"
            onClick={() => {
              closeOverlays();
              if (lookIndex !== null && (view !== 'home' || lookIndex !== currentIndex)) {
                onGoToLook(lookIndex);
                setTimeout(() => openQuickView(look, item), view !== 'home' ? 120 : TRANSITION_MS + 40);
              } else {
                openQuickView(look, item);
              }
            }}
          >
            <div className="search-thumb">
              <div className="search-thumb-inner">
                <CropImage look={look} item={item} multiplier={0.9} />
              </div>
            </div>
            <div className="search-name">{item.name}</div>
            <div className="search-price" data-usd={item.price}>
              {formatPrice(item.price, currency)}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
