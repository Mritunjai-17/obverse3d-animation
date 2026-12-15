import { useState } from 'react';
import { motion } from 'motion/react';
import { Card3D } from '@/components/motion/Card3D';
import { FooterSection } from '@/components/sections/FooterSection';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { Department, ProductCategory } from '@/types';
import { formatPrice } from '@/utils/format';

type SortKey = 'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'AW26' | 'SS27';
type ColorFilter = 'ALL' | 'DARK' | 'BLUE' | 'BONE' | 'SAGE';

const DEPT_TABS: { key: Department; label: string }[] = [
  { key: 'MEN', label: 'Men' },
  { key: 'WOMEN', label: 'Women' },
  { key: 'KIDS', label: 'Kids' },
];

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  JEANS: 'Jeans',
  TROUSERS: 'Trousers',
  SHIRTS: 'Shirts',
  TSHIRTS: 'T-Shirts',
  TOPS: 'Tops',
  JACKETS: 'Jackets',
  HOODIES: 'Hoodies',
  KURTIS: 'Kurtis',
  VESTS: 'Vests',
  KNITWEAR: 'Knitwear',
  FOOTWEAR: 'Footwear',
  BAGS: 'Bags',
};

const SUBCATEGORY_ORDER: Record<Department, ProductCategory[]> = {
  MEN: [
    'JEANS',
    'TROUSERS',
    'SHIRTS',
    'TSHIRTS',
    'JACKETS',
    'HOODIES',
    'VESTS',
    'KNITWEAR',
    'FOOTWEAR',
    'BAGS',
  ],
  WOMEN: ['JEANS', 'TOPS', 'JACKETS', 'KURTIS', 'TROUSERS', 'FOOTWEAR'],
  KIDS: ['TSHIRTS', 'HOODIES', 'JEANS', 'JACKETS'],
};

const DEPT_SUBTITLES: Record<Department, string> = {
  MEN: 'Ghost-mannequin jackets, boxy hoodies, utility overshirts, heavy tees, wide denim, knitwear, combat boots, and ballistic bags.',
  WOMEN: 'Ghost-mannequin bone storm jackets, tailored kurtis, ribbed wrap tops, wide denim, sage cargo trousers, and trail sneakers.',
  KIDS: 'Ghost-mannequin colorblock jackets, sage & slate hoodies, pocket tees, and ash & indigo cargo jeans (4Y–10Y).',
};

function matchesColorFamily(colorName: string, filter: ColorFilter): boolean {
  if (filter === 'ALL') return true;
  const c = colorName.toLowerCase();
  if (filter === 'DARK') {
    return (
      c.includes('black') ||
      c.includes('obsidian') ||
      c.includes('charcoal') ||
      c.includes('carbon') ||
      c.includes('slate') ||
      c.includes('indigo')
    );
  }
  if (filter === 'BLUE') return c.includes('cobalt') || c.includes('navy');
  if (filter === 'BONE') {
    return (
      c.includes('bone') ||
      c.includes('sand') ||
      c.includes('cream') ||
      c.includes('ice') ||
      c.includes('light') ||
      c.includes('mist')
    );
  }
  if (filter === 'SAGE') return c.includes('sage') || c.includes('olive');
  return true;
}

export function DepartmentPage() {
  const activeDepartment = useAppStore((s) => s.activeDepartment);
  const activeSubcategory = useAppStore((s) => s.activeSubcategory);
  const currency = useAppStore((s) => s.currency);
  const wishlist = useAppStore((s) => s.wishlist);
  const openDepartment = useAppStore((s) => s.openDepartment);
  const setSubcategory = useAppStore((s) => s.setSubcategory);
  const goHome = useAppStore((s) => s.goHome);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const addToBag = useAppStore((s) => s.addToBag);
  const toggleWishlist = useAppStore((s) => s.toggleWishlist);

  const [sortBy, setSortBy] = useState<SortKey>('FEATURED');
  const [colorFilter, setColorFilter] = useState<ColorFilter>('ALL');

  const deptEntries = ALL_ARCHIVE_ENTRIES.filter(
    (entry) => entry.department === activeDepartment
  );

  const availableCats = new Set(deptEntries.map((e) => e.category));
  const subTabs = SUBCATEGORY_ORDER[activeDepartment].filter((cat) =>
    availableCats.has(cat)
  );

  let visibleEntries = deptEntries.filter(({ category, item, look }) => {
    if (activeSubcategory !== 'ALL' && category !== activeSubcategory) return false;
    if (!matchesColorFamily(item.color, colorFilter)) return false;
    if (sortBy === 'AW26' && look.season !== 'AW26') return false;
    if (sortBy === 'SS27' && look.season !== 'SS27') return false;
    return true;
  });

  if (sortBy === 'PRICE_ASC') {
    visibleEntries = [...visibleEntries].sort((a, b) => a.item.price - b.item.price);
  } else if (sortBy === 'PRICE_DESC') {
    visibleEntries = [...visibleEntries].sort((a, b) => b.item.price - a.item.price);
  }

  const deptTitle =
    activeDepartment === 'MEN'
      ? 'Men'
      : activeDepartment === 'WOMEN'
      ? 'Women'
      : 'Kids';

  return (
    <motion.div
      key={activeDepartment}
      className="dept-page"
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      transition={{ duration: 0.75, ease: [0.77, 0, 0.18, 1] }}
    >
      <div className="dept-page-head">
        <div className="dept-back-row">
          <button
            type="button"
            className="tlink"
            data-cur="Back"
            onClick={() => goHome('archive')}
          >
            ← Back to Lookbook
          </button>

          <div className="filter-row" role="tablist" aria-label="Switch department">
            {DEPT_TABS.map((d) => (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={activeDepartment === d.key}
                className={`filter-pill${activeDepartment === d.key ? ' is-active' : ''}`}
                data-cur={d.label}
                onClick={() => {
                  setColorFilter('ALL');
                  setSortBy('FEATURED');
                  openDepartment(d.key);
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sec-head" style={{ marginBottom: '20px' }}>
          <div>
            <div className="sec-kicker">
              Department · {deptTitle} ({visibleEntries.length})
            </div>
            <h1 className="sec-title">{deptTitle} Collection</h1>
          </div>
          <p className="sec-sub">{DEPT_SUBTITLES[activeDepartment]}</p>
        </div>

        <div className="filter-row" role="tablist" aria-label="Filter categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeSubcategory === 'ALL'}
            className={`filter-pill${activeSubcategory === 'ALL' ? ' is-active' : ''}`}
            data-cur="All"
            onClick={() => setSubcategory('ALL')}
          >
            All {deptTitle} ({deptEntries.length})
          </button>
          {subTabs.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeSubcategory === cat}
              className={`filter-pill${activeSubcategory === cat ? ' is-active' : ''}`}
              data-cur={CATEGORY_LABELS[cat]}
              onClick={() => setSubcategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Colour & Sort Bar */}
        <div className="dept-toolbar">
          <div className="filter-row" aria-label="Filter by tone">
            {(
              [
                ['ALL', 'All Tones'],
                ['DARK', 'Obsidian / Slate'],
                ['BLUE', 'Cobalt / Navy'],
                ['BONE', 'Bone / Sand'],
                ['SAGE', 'Sage'],
              ] as [ColorFilter, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`filter-pill${colorFilter === k ? ' is-active' : ''}`}
                data-cur={label}
                onClick={() => setColorFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="filter-row" aria-label="Sort products">
            {(
              [
                ['FEATURED', 'Featured'],
                ['PRICE_ASC', 'Price ↑'],
                ['PRICE_DESC', 'Price ↓'],
                ['AW26', 'AW26'],
                ['SS27', 'SS27'],
              ] as [SortKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`filter-pill${sortBy === k ? ' is-active' : ''}`}
                data-cur={label}
                onClick={() => setSortBy(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="dept-catalog-wrap">
        {visibleEntries.length === 0 ? (
          <p className="bag-empty">
            No garments match the current tone/season filter.{' '}
            <button
              type="button"
              className="tlink"
              onClick={() => {
                setColorFilter('ALL');
                setSortBy('FEATURED');
                setSubcategory('ALL');
              }}
            >
              Reset filters →
            </button>
          </p>
        ) : (
          <div className="catalog-grid">
            {visibleEntries.map(({ look, item, category }, i) => {
              const itemSizes = item.sizes ?? SIZES;
              const isSaved = wishlist.includes(item.id);
              return (
                <Card3D key={item.id} index={i} enableLayout tiltStrength={10}>
                  <article className="prod-card">
                    <div className="prod-media-wrap">
                      <button
                        type="button"
                        className="prod-media"
                        data-cur={item.tryOn ? 'Try On' : 'Quick view'}
                        onClick={() => openQuickView(look, item)}
                      >
                        <div className="prod-media-inner">
                          <CropImage look={look} item={item} multiplier={0.9} />
                        </div>
                        <span className="prod-code-tag">
                          {item.tryOn ? 'TRY-ON · ' : ''}
                          {CATEGORY_LABELS[category]}
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`prod-wish-btn${isSaved ? ' is-saved' : ''}`}
                        data-cur={isSaved ? 'Saved' : 'Save'}
                        aria-label={isSaved ? 'Remove from saved' : 'Save item'}
                        onClick={() => toggleWishlist(item.id, item.name)}
                      >
                        {isSaved ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="prod-body">
                      <div className="prod-top">
                        <button
                          type="button"
                          className="prod-name"
                          data-cur="Quick view"
                          onClick={() => openQuickView(look, item)}
                        >
                          {item.name}
                        </button>
                        <span className="prod-price" data-usd={item.price}>
                          {formatPrice(item.price, currency)}
                        </span>
                      </div>

                      <div className="prod-collab">
                        {look.collab} · {item.color}
                      </div>

                      <div className="prod-swatches">
                        {item.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="prod-swatch"
                            style={{ background: hex }}
                          />
                        ))}
                      </div>

                      <div
                        className="prod-quick-sizes"
                        style={
                          itemSizes.length === 1
                            ? { gridTemplateColumns: '1fr' }
                            : undefined
                        }
                      >
                        {itemSizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            className="prod-size-btn"
                            data-cur={`Add ${sz}`}
                            onClick={(e) => {
                              const card = (e.currentTarget as HTMLElement).closest(
                                '.prod-card'
                              );
                              const mediaEl =
                                card?.querySelector<HTMLElement>('.prod-media') ?? null;
                              addToBag(look, item, item.color, sz);
                              launchFlyToBag(look, item, mediaEl, triggerBagLandBump);
                            }}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </article>
                </Card3D>
              );
            })}
          </div>
        )}
      </main>

      <FooterSection />
    </motion.div>
  );
}
