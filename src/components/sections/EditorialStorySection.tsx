import { Card3D } from '@/components/motion/Card3D';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { CropImage } from '@/components/ui/CropImage';
import { LOOKS, STUDIO_PIECES } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';
import { formatPrice } from '@/utils/format';

const SPECS = [
  {
    idx: '01',
    title: '3-Layer Storm Membrane',
    desc: 'Matte ripstop nylon and ePTFE laminates with ultrasonic seam tape across the AK 07 trench, OB 12 anorak, and NH 09 cape.',
  },
  {
    idx: '02',
    title: 'Modular Webbing & Fidlock Carry',
    desc: 'Quick-release anodized hardware and 1680D ballistic Cordura storage across the OB 01 vest, OB 04 sling, and MT 11 jumpsuit.',
  },
  {
    idx: '03',
    title: 'Articulated Patterning & Heavy Gauge Knit',
    desc: 'Engineered 5-gauge merino-polyamide knitwear, darted cargo trousers, and dual-density Vibram / EVA footwear.',
  },
];

const DETAIL_CARDS = [
  { look: STUDIO_PIECES[0].look, item: STUDIO_PIECES[0].item, label: '01 / Modular Vest — OB 01' },
  { look: STUDIO_PIECES[1].look, item: STUDIO_PIECES[1].item, label: '02 / Ballistic Sling — OB 04' },
  { look: STUDIO_PIECES[2].look, item: STUDIO_PIECES[2].item, label: '03 / Heavy Rib Knit — OB 08' },
  { look: LOOKS[0], item: LOOKS[0].items[0], label: '04 / Storm Trench — AK 07' },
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
