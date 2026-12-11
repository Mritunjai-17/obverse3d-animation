import { Card3D } from '@/components/motion/Card3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { CropImage } from '@/components/ui/CropImage';
import { KIDS_STUDIO_PIECES } from '@/data/kids';
import { MEN_STUDIO_PIECES } from '@/data/men';
import { WOMEN_STUDIO_PIECES } from '@/data/women';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

const SPECS = [
  {
    idx: '01',
    title: '3-Layer Storm Membrane',
    desc: 'Matte ripstop nylon and ePTFE laminates with ultrasonic seam tape across the VESTRA shells and OB 12 storm anorak.',
  },
  {
    idx: '02',
    title: 'Tailored Kurtis, Denim & Carry',
    desc: 'Architectural wide denim, tailored tech kurtis, and 1680D ballistic Cordura slings across Men & Women.',
  },
  {
    idx: '03',
    title: 'Junior Utility & Heavy Gauge Knit',
    desc: 'Kid-proportioned storm parkas, snap hoodies, and reinforced cargo denim alongside 5-gauge merino-polyamide knitwear.',
  },
];

const DETAIL_CARDS = [
  { look: WOMEN_STUDIO_PIECES[0].look, item: WOMEN_STUDIO_PIECES[0].item, label: '01 / Women · Bone Storm Jacket — OB 26' },
  { look: WOMEN_STUDIO_PIECES[2].look, item: WOMEN_STUDIO_PIECES[2].item, label: '02 / Women · Cobalt Kurti — OB 28' },
  { look: KIDS_STUDIO_PIECES[0].look, item: KIDS_STUDIO_PIECES[0].item, label: '03 / Kids · Colorblock Shell — OB 31' },
  { look: MEN_STUDIO_PIECES[6].look, item: MEN_STUDIO_PIECES[6].item, label: '04 / Men · Storm Shell — OB 12' },
];

export function EditorialStorySection() {
  const currency = useAppStore((s) => s.currency);
  const openQuickView = useAppStore((s) => s.openQuickView);

  return (
    <section className="home-band" id="story" aria-label="Material architecture">
      <div className="story-grid">
        <ScrollReveal className="story-copy">
          <div className="sec-kicker">03 — Material Architecture</div>
          <h2 className="story-lead">
            Built as modular protection — stripped of ornament, tested in motion.
          </h2>
          <p className="story-text">
            Each OBVERSE release pairs an independent pattern studio with technical
            textile mills. Inspect individual studio garments for full material breakdowns
            and construction details.
          </p>

          <div className="spec-list">
            {SPECS.map((s) => (
              <div key={s.idx} className="spec-row">
                <div className="spec-idx">{s.idx}</div>
                <div>
                  <div className="spec-title">{s.title}</div>
                  <div className="spec-desc">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>

        <div className="story-right">
          <div className="story-cards">
            {DETAIL_CARDS.map((card, i) => (
              <Card3D key={card.item.id} index={i} tiltStrength={11}>
                <button
                  type="button"
                  className="story-card"
                  style={{ width: '100%' }}
                  data-cur="Inspect"
                  onClick={() => openQuickView(card.look, card.item)}
                >
                  <div className="story-card-crop">
                    <div className="story-card-crop-inner">
                      <CropImage look={card.look} item={card.item} multiplier={1.08} />
                    </div>
                  </div>
                  <div className="story-card-cap">
                    <span>{card.label}</span>
                    <span data-usd={card.item.price}>
                      {formatPrice(card.item.price, currency)}
                    </span>
                  </div>
                </button>
              </Card3D>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
