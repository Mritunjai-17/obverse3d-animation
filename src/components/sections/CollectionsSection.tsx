import { Card3D } from '@/components/motion/Card3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { LOOKS } from '@/constants/config';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice, getLookTotal } from '@/utils/format';

interface CollectionsSectionProps {
  onSelectLook: (index: number) => void;
}

export function CollectionsSection({ onSelectLook }: CollectionsSectionProps) {
  const currentIndex = useAppStore((s) => s.currentIndex);
  const currency = useAppStore((s) => s.currency);
  const addToBag = useAppStore((s) => s.addToBag);

  const handleViewLook = (index: number) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => onSelectLook(index), 260);
  };

  const handleAddLook = (index: number, sourceEl: HTMLElement | null) => {
    const look = LOOKS[index];
    look.items.forEach((item, i) => {
      setTimeout(() => {
        addToBag(look, item, item.color, 'M');
        launchFlyToBag(look, item, sourceEl, triggerBagLandBump);
      }, i * 220);
    });
  };

  return (
    <section className="home-band" id="collections" aria-label="Collaborations">
      <ScrollReveal>
        <div className="sec-head">
          <div>
            <div className="sec-kicker">01 — Capsules</div>
            <h2 className="sec-title">AW26 / SS27 Collaborations</h2>
          </div>
          <p className="sec-sub">
            Five modular outerwear and footwear capsules engineered in weatherproof
            ripstop, insulated micro-loft, and sealed Cordura shells.
          </p>
        </div>
      </ScrollReveal>

      <div className="collabs-grid">
        {LOOKS.map((look, idx) => {
          const totalUsd = getLookTotal(look);
          return (
            <Card3D key={look.id} index={idx} className="collab-card-wrap">
              <article
                className={`collab-card${idx === currentIndex ? ' is-current' : ''}`}
              >
                <button
                  type="button"
                  className="collab-fig"
                  data-cur="View look"
                  onClick={() => handleViewLook(idx)}
                >
                  <span className="collab-num">0{idx + 1}</span>
                  <span className="collab-season">{look.season}</span>
                  <img src={look.img} alt={look.collab} loading="lazy" />
                </button>

                <div className="collab-body">
                  <div className="collab-title">{look.collab}</div>
                  <div className="collab-meta">
                    <span>{look.items.length} positions</span>
                    <span className="collab-price" data-usd={totalUsd}>
                      {formatPrice(totalUsd, currency)}
                    </span>
                  </div>

                  <div className="collab-actions">
                    <button
                      type="button"
                      className="collab-action-btn"
                      data-cur="View look"
                      onClick={() => handleViewLook(idx)}
                    >
                      <span>Look 0{idx + 1} ↑</span>
                    </button>
                    <button
                      type="button"
                      className="collab-action-btn"
                      data-cur="Add look"
                      onClick={(e) => handleAddLook(idx, e.currentTarget)}
                    >
                      <span>Add look +</span>
                    </button>
                  </div>
                </div>
              </article>
            </Card3D>
          );
        })}
      </div>
    </section>
  );
}
