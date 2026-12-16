import { useMemo, useRef, useState } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useAppStore } from '@/store/useAppStore';
import type { Department, ProductCategory } from '@/types';

type GuideTab = 'TOPS' | 'BOTTOMS' | 'FOOTWEAR' | 'KIDS';

const TOPS_ROWS = [
  { size: 'XS', chestCm: 92, shoulderCm: 44, lengthCm: 64 },
  { size: 'S', chestCm: 98, shoulderCm: 46, lengthCm: 67 },
  { size: 'M', chestCm: 104, shoulderCm: 48, lengthCm: 70 },
  { size: 'L', chestCm: 112, shoulderCm: 50, lengthCm: 73 },
  { size: 'XL', chestCm: 120, shoulderCm: 52, lengthCm: 76 },
];

const BOTTOMS_ROWS = [
  { size: '26', waistCm: 68, hipCm: 92, inseamCm: 76 },
  { size: '28', waistCm: 73, hipCm: 97, inseamCm: 77 },
  { size: '30', waistCm: 78, hipCm: 102, inseamCm: 78 },
  { size: '32', waistCm: 83, hipCm: 107, inseamCm: 79 },
  { size: '34', waistCm: 88, hipCm: 112, inseamCm: 80 },
];

const FOOTWEAR_ROWS = [
  { eu: '36 / 37', us: '5.5–6.5', uk: '4–5', cm: 23.5 },
  { eu: '38 / 39', us: '7–8', uk: '5.5–6.5', cm: 24.8 },
  { eu: '40 / 41', us: '7.5–8.5', uk: '6.5–7.5', cm: 26.0 },
  { eu: '42 / 43', us: '9–10', uk: '8–9', cm: 27.3 },
];

const KIDS_ROWS = [
  { size: '4Y', age: '3–4 yrs', heightCm: 104, chestCm: 56 },
  { size: '6Y', age: '5–6 yrs', heightCm: 116, chestCm: 61 },
  { size: '8Y', age: '7–8 yrs', heightCm: 128, chestCm: 66 },
  { size: '10Y', age: '9–10 yrs', heightCm: 140, chestCm: 72 },
];

function getInitialTab(dept?: Department, cat?: ProductCategory): GuideTab {
  if (dept === 'KIDS') return 'KIDS';
  if (cat === 'FOOTWEAR') return 'FOOTWEAR';
  if (cat === 'JEANS' || cat === 'TROUSERS') return 'BOTTOMS';
  return 'TOPS';
}

export function SizeGuideModal() {
  const sizeGuideOpen = useAppStore((s) => s.sizeGuideOpen);
  const qvState = useAppStore((s) => s.qvState);
  const setSizeGuideOpen = useAppStore((s) => s.setSizeGuideOpen);
  const setQvSize = useAppStore((s) => s.setQvSize);
  const showToast = useAppStore((s) => s.showToast);
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, sizeGuideOpen);

  const defaultTab = getInitialTab(qvState?.item.department, qvState?.item.category);
  const [tab, setTab] = useState<GuideTab>(defaultTab);
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [heightCm, setHeightCm] = useState(174);
  const [weightKg, setWeightKg] = useState(68);
  const [fitPref, setFitPref] = useState<'tailored' | 'regular' | 'oversized'>('regular');

  const fmtLen = (cm: number) =>
    unit === 'cm' ? `${cm} cm` : `${(cm / 2.54).toFixed(1)} in`;

  const recommendedSize = useMemo(() => {
    const sizes = qvState?.item.sizes ?? ['S', 'M', 'L', 'XL'];
    if (sizes.includes('4Y')) {
      if (heightCm < 112) return '4Y';
      if (heightCm < 124) return '6Y';
      if (heightCm < 136) return '8Y';
      return '10Y';
    }
    if (sizes.includes('28') || sizes.includes('26')) {
      const score = weightKg + (fitPref === 'oversized' ? 4 : fitPref === 'tailored' ? -3 : 0);
      if (score < 58 && sizes.includes('26')) return '26';
      if (score < 67 && sizes.includes('28')) return '28';
      if (score < 77 && sizes.includes('30')) return '30';
      if (score < 86 && sizes.includes('32')) return '32';
      return sizes[sizes.length - 1];
    }
    if (sizes.includes('40') || sizes.includes('36')) {
      return sizes[Math.min(1, sizes.length - 1)];
    }
    const bmiBias = heightCm * 0.42 + weightKg * 0.72 + (fitPref === 'oversized' ? 8 : fitPref === 'tailored' ? -6 : 0);
    if (bmiBias < 114 && sizes.includes('XS')) return 'XS';
    if (bmiBias < 122 && sizes.includes('S')) return 'S';
    if (bmiBias < 131 && sizes.includes('M')) return 'M';
    if (bmiBias < 141 && sizes.includes('L')) return 'L';
    return sizes[sizes.length - 1];
  }, [heightCm, weightKg, fitPref, qvState?.item.sizes]);

  if (!sizeGuideOpen) return null;

  const activeTab = tab || defaultTab;

  return (
    <div
      className="sg-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Size guide and fit finder"
      onClick={() => setSizeGuideOpen(false)}
    >
      <div ref={modalRef} className="sg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sg-head">
          <div>
            <div className="sec-kicker" style={{ marginBottom: '4px' }}>
              OBVERSE Sizing
            </div>
            <h3 className="sg-title">Size Guide &amp; Fit Calculator</h3>
          </div>
          <button
            type="button"
            className="close-btn"
            aria-label="Close size guide"
            onClick={() => setSizeGuideOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="sg-controls">
          <div className="filter-row">
            {(
              [
                ['TOPS', 'Tops & Jackets'],
                ['BOTTOMS', 'Jeans & Trousers'],
                ['FOOTWEAR', 'Footwear'],
                ['KIDS', 'Kids (4Y–10Y)'],
              ] as [GuideTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`filter-pill${activeTab === k ? ' is-active' : ''}`}
                onClick={() => setTab(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="sg-unit-toggle">
            <button
              type="button"
              className={`filter-pill${unit === 'cm' ? ' is-active' : ''}`}
              onClick={() => setUnit('cm')}
            >
              CM
            </button>
            <button
              type="button"
              className={`filter-pill${unit === 'in' ? ' is-active' : ''}`}
              onClick={() => setUnit('in')}
            >
              IN
            </button>
          </div>
        </div>

        <div className="sg-table-wrap">
          {activeTab === 'TOPS' && (
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chest</th>
                  <th>Shoulder</th>
                  <th>Length</th>
                </tr>
              </thead>
              <tbody>
                {TOPS_ROWS.map((r) => (
                  <tr key={r.size}>
                    <td>{r.size}</td>
                    <td>{fmtLen(r.chestCm)}</td>
                    <td>{fmtLen(r.shoulderCm)}</td>
                    <td>{fmtLen(r.lengthCm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'BOTTOMS' && (
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Waist</th>
                  <th>Hip</th>
                  <th>Inseam</th>
                </tr>
              </thead>
              <tbody>
                {BOTTOMS_ROWS.map((r) => (
                  <tr key={r.size}>
                    <td>{r.size}</td>
                    <td>{fmtLen(r.waistCm)}</td>
                    <td>{fmtLen(r.hipCm)}</td>
                    <td>{fmtLen(r.inseamCm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'FOOTWEAR' && (
            <table className="sg-table">
              <thead>
                <tr>
                  <th>EU</th>
                  <th>US</th>
                  <th>UK</th>
                  <th>Foot Length</th>
                </tr>
              </thead>
              <tbody>
                {FOOTWEAR_ROWS.map((r) => (
                  <tr key={r.eu}>
                    <td>{r.eu}</td>
                    <td>{r.us}</td>
                    <td>{r.uk}</td>
                    <td>{fmtLen(r.cm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'KIDS' && (
            <table className="sg-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Age</th>
                  <th>Height</th>
                  <th>Chest</th>
                </tr>
              </thead>
              <tbody>
                {KIDS_ROWS.map((r) => (
                  <tr key={r.size}>
                    <td>{r.size}</td>
                    <td>{r.age}</td>
                    <td>{fmtLen(r.heightCm)}</td>
                    <td>{fmtLen(r.chestCm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="sg-calc">
          <div className="sec-kicker" style={{ marginBottom: '10px' }}>
            Fit Estimator
          </div>
          <div className="sg-calc-inputs">
            <label className="sg-field">
              <span>Height ({heightCm} cm)</span>
              <input
                type="range"
                min={100}
                max={200}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
              />
            </label>
            <label className="sg-field">
              <span>Weight ({weightKg} kg)</span>
              <input
                type="range"
                min={20}
                max={115}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
              />
            </label>
            <div className="sg-field">
              <span>Silhouette</span>
              <div className="filter-row">
                {(['tailored', 'regular', 'oversized'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`filter-pill${fitPref === f ? ' is-active' : ''}`}
                    onClick={() => setFitPref(f)}
                  >
                    {f[0].toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="sg-result">
            <div>
              <span className="sg-res-label">Recommended Size</span>
              <strong className="sg-res-val">{recommendedSize}</strong>
            </div>
            {qvState && (
              <button
                type="button"
                className="qv-pill-btn"
                onClick={() => {
                  setQvSize(recommendedSize);
                  setSizeGuideOpen(false);
                  showToast(`Applied size ${recommendedSize}`);
                }}
              >
                Apply Size {recommendedSize} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
