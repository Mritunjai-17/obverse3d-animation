import { motion } from 'motion/react';
import { Card3D } from '@/components/motion/Card3D';
import { FooterSection } from '@/components/sections/FooterSection';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { Department, ProductCategory } from '@/types';
import { formatPrice } from '@/utils/format';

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

export function DepartmentPage() {
  const activeDepartment = useAppStore((s) => s.activeDepartment);
  const activeSubcategory = useAppStore((s) => s.activeSubcategory);
  const currency = useAppStore((s) => s.currency);
  const openDepartment = useAppStore((s) => s.openDepartment);
  const setSubcategory = useAppStore((s) => s.setSubcategory);
  const goHome = useAppStore((s) => s.goHome);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const addToBag = useAppStore((s) => s.addToBag);

  const deptEntries = ALL_ARCHIVE_ENTRIES.filter(
    (entry) => entry.department === activeDepartment
  );

  const availableCats = new Set(deptEntries.map((e) => e.category));
  const subTabs = SUBCATEGORY_ORDER[activeDepartment].filter((cat) =>
    availableCats.has(cat)
  );

  const visibleEntries = deptEntries.filter(({ category }) =>
    activeSubcategory === 'ALL' ? true : category === activeSubcategory
  );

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
                onClick={() => openDepartment(d.key)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sec-head" style={{ marginBottom: '22px' }}>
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
      </div>

      <main className="dept-catalog-wrap">
        <div className="catalog-grid">
          {visibleEntries.map(({ look, item, category }, i) => {
            const itemSizes = item.sizes ?? SIZES;
            return (
              <Card3D key={item.id} index={i} enableLayout tiltStrength={10}>
                <article className="prod-card">
                  <button
                    type="button"
                    className="prod-media"
                    data-cur="Quick view"
                    onClick={() => openQuickView(look, item)}
                  >
                    <div className="prod-media-inner">
                      <CropImage look={look} item={item} multiplier={0.9} />
                    </div>
                    <span className="prod-code-tag">
                      {item.code} · {CATEGORY_LABELS[category]}
                    </span>
                  </button>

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
      </main>

      <FooterSection />
    </motion.div>
  );
}
