import { useState } from 'react';
import { Card3D } from '@/components/motion/Card3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES, SIZES } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { ProductCategory } from '@/types';
import { formatPrice } from '@/utils/format';

type FilterKey = 'ALL' | ProductCategory;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: `All (${ALL_ARCHIVE_ENTRIES.length})` },
  { key: 'OUTERWEAR', label: 'Outerwear' },
  { key: 'VESTS', label: 'Vests' },
  { key: 'KNITWEAR', label: 'Knitwear' },
  { key: 'SHELLS', label: 'Shells' },
  { key: 'TROUSERS', label: 'Trousers' },
  { key: 'FOOTWEAR', label: 'Footwear' },
  { key: 'BAGS', label: 'Bags' },
];

export function ProductCatalogSection() {
  const currency = useAppStore((s) => s.currency);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const addToBag = useAppStore((s) => s.addToBag);

  const [filter, setFilter] = useState<FilterKey>('ALL');

  const visibleEntries = ALL_ARCHIVE_ENTRIES.filter(({ category }) =>
    filter === 'ALL' ? true : category === filter
  );

  return (
    <section className="home-band is-alt" id="archive" aria-label="Product catalog">
      <ScrollReveal>
        <div className="sec-head">
          <div>
            <div className="sec-kicker">02 — Archive</div>
            <h2 className="sec-title">{ALL_ARCHIVE_ENTRIES.length} Technical Pieces</h2>
          </div>

          <div className="filter-row" role="tablist" aria-label="Filter garments">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`filter-pill${filter === f.key ? ' is-active' : ''}`}
                data-cur="Filter"
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </ScrollReveal>

      <div className="catalog-grid">
        {visibleEntries.map(({ look, item }, i) => (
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
                  {item.code} · {look.season}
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

                <div className="prod-quick-sizes">
                  {SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className="prod-size-btn"
                      data-cur={`Add ${sz}`}
                      onClick={(e) => {
                        const card = (e.currentTarget as HTMLElement).closest('.prod-card');
                        const mediaEl = card?.querySelector<HTMLElement>('.prod-media') ?? null;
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
        ))}
      </div>
    </section>
  );
}
