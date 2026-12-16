import { useRef, useState } from 'react';
import { CropImage } from '@/components/ui/CropImage';
import { ALL_ARCHIVE_ENTRIES } from '@/constants/config';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { requestTryOnComposite } from '@/services/apiClient';
import { launchFlyToBag, triggerBagLandBump } from '@/services/flyToBag';
import { useAppStore } from '@/store/useAppStore';
import type { Department, StudioArchiveEntry } from '@/types';
import { formatPrice } from '@/utils/format';

type Occasion = 'streetwear' | 'everyday' | 'travel' | 'tailored';
type TonePref = 'auto' | 'cobalt' | 'earth' | 'mono';

interface PhotoAnalysis {
  luminance: number;
  warmBias: number;
  detectedTone: 'Warm' | 'Cool' | 'Neutral';
  contrastLabel: 'High Contrast' | 'Balanced' | 'Soft Tonal';
  swatches: string[];
}

function analyzeUploadedImage(url: string): Promise<PhotoAnalysis> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no ctx');
        ctx.drawImage(img, 0, 0, 48, 48);
        const { data } = ctx.getImageData(0, 0, 48, 48);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let lumSum = 0;
        let minLum = 255;
        let maxLum = 0;
        const n = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          rSum += r;
          gSum += g;
          bSum += b;
          lumSum += lum;
          if (lum < minLum) minLum = lum;
          if (lum > maxLum) maxLum = lum;
        }

        const avgR = rSum / n;
        const avgB = bSum / n;
        const warmBias = avgR - avgB;
        const detectedTone =
          warmBias > 10 ? 'Warm' : warmBias < -6 ? 'Cool' : 'Neutral';
        const spread = maxLum - minLum;
        const contrastLabel =
          spread > 180 ? 'High Contrast' : spread > 110 ? 'Balanced' : 'Soft Tonal';

        const samplePts = [
          [12, 12],
          [24, 24],
          [34, 34],
        ];
        const swatches = samplePts.map(([sx, sy]) => {
          const offset = (sy * 48 + sx) * 4;
          const r = data[offset] ?? 32;
          const g = data[offset + 1] ?? 36;
          const b = data[offset + 2] ?? 48;
          return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        });

        resolve({
          luminance: Math.round(lumSum / n),
          warmBias: Math.round(warmBias),
          detectedTone,
          contrastLabel,
          swatches,
        });
      } catch {
        resolve({
          luminance: 120,
          warmBias: 4,
          detectedTone: 'Neutral',
          contrastLabel: 'Balanced',
          swatches: ['#1d1f26', '#4a5568', '#c4c7ce'],
        });
      }
    };
    img.onerror = () =>
      resolve({
        luminance: 120,
        warmBias: 4,
        detectedTone: 'Neutral',
        contrastLabel: 'Balanced',
        swatches: ['#1d1f26', '#4a5568', '#c4c7ce'],
      });
    img.src = url;
  });
}

function buildRecommendations(
  dept: Department,
  occasion: Occasion,
  tone: TonePref,
  analysis: PhotoAnalysis | null
): { entries: StudioArchiveEntry[]; summary: string } {
  const pool = ALL_ARCHIVE_ENTRIES.filter((e) => e.department === dept);
  const effectiveTone: TonePref =
    tone !== 'auto'
      ? tone
      : analysis?.detectedTone === 'Warm'
      ? 'earth'
      : analysis?.detectedTone === 'Cool'
      ? 'cobalt'
      : 'mono';

  const scoreItem = (entry: StudioArchiveEntry): number => {
    let score = 0;
    const text = `${entry.item.name} ${entry.item.color} ${entry.category}`.toLowerCase();

    if (occasion === 'streetwear' && (entry.category === 'HOODIES' || entry.category === 'JACKETS' || entry.category === 'JEANS')) score += 4;
    if (occasion === 'travel' && (entry.category === 'JACKETS' || entry.category === 'BAGS' || entry.category === 'FOOTWEAR')) score += 4;
    if (occasion === 'tailored' && (entry.category === 'SHIRTS' || entry.category === 'KURTIS' || entry.category === 'TOPS')) score += 5;
    if (occasion === 'everyday' && (entry.category === 'TSHIRTS' || entry.category === 'JEANS' || entry.category === 'KNITWEAR')) score += 4;

    if (effectiveTone === 'cobalt' && (text.includes('cobalt') || text.includes('navy') || text.includes('ice'))) score += 3;
    if (effectiveTone === 'earth' && (text.includes('sage') || text.includes('sand') || text.includes('bone'))) score += 3;
    if (effectiveTone === 'mono' && (text.includes('black') || text.includes('charcoal') || text.includes('slate'))) score += 3;

    if (entry.item.tryOn) score += 1;
    return score;
  };

  const ranked = [...pool].sort((a, b) => scoreItem(b) - scoreItem(a));

  // Ensure category diversity (e.g., top/jacket + bottom + footwear/accessory)
  const picked: StudioArchiveEntry[] = [];
  const seenCats = new Set<string>();
  for (const e of ranked) {
    if (!seenCats.has(e.category) && picked.length < 4) {
      picked.push(e);
      seenCats.add(e.category);
    }
  }
  for (const e of ranked) {
    if (!picked.includes(e) && picked.length < 4) picked.push(e);
  }

  const toneNote = analysis
    ? `${analysis.detectedTone} lighting tone (${analysis.contrastLabel}) detected`
    : `${effectiveTone.toUpperCase()} palette selected`;

  return {
    entries: picked,
    summary: `${toneNote} — curated ${dept.toLowerCase()} ${occasion} kit balancing structure and colour contrast.`,
  };
}

export function StyleMatchDrawer() {
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const currency = useAppStore((s) => s.currency);
  const closeOverlays = useAppStore((s) => s.closeOverlays);
  const openQuickView = useAppStore((s) => s.openQuickView);
  const addToBag = useAppStore((s) => s.addToBag);

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [dept, setDept] = useState<Department>('MEN');
  const [occasion, setOccasion] = useState<Occasion>('streetwear');
  const [tonePref, setTonePref] = useState<TonePref>('auto');
  const [previewEntry, setPreviewEntry] = useState<StudioArchiveEntry | null>(null);
  const [fitScale, setFitScale] = useState(64);
  const [fitY, setFitY] = useState(28);
  const [tryOnNote, setTryOnNote] = useState('');
  const [results, setResults] = useState<{
    entries: StudioArchiveEntry[];
    summary: string;
  } | null>(null);

  const drawerRef = useRef<HTMLElement>(null);
  const isOpen = activeOverlay === 'style';
  useFocusTrap(drawerRef, isOpen);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    setAnalyzing(true);
    const stats = await analyzeUploadedImage(url);
    setAnalysis(stats);
    setAnalyzing(false);
    setResults(buildRecommendations(dept, occasion, tonePref, stats));
  };

  const handleMatch = () => {
    setResults(buildRecommendations(dept, occasion, tonePref, analysis));
  };

  return (
    <section
      ref={drawerRef}
      role="dialog"
      aria-modal={isOpen}
      className={`drawer${isOpen ? ' is-open' : ''}`}
      aria-label="AI Style Match"
    >
      <div className="drawer-head">
        <span>AI Style Match · Preview</span>
        <button
          type="button"
          className="close-btn"
          aria-label="Close"
          onClick={closeOverlays}
        >
          ×
        </button>
      </div>

      <div className="drawer-body">
        <p className="qv-desc" style={{ marginTop: 0, marginBottom: '14px' }}>
          Upload a clear daylight photo to sample lighting &amp; contrast locally in your
          browser, then generate matching outfits from our Men, Women &amp; Kids archive.
        </p>

        <label className="style-upload-box">
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFile}
          />
          {photoUrl ? (
            <img src={photoUrl} alt="Uploaded portrait preview" className="style-preview-img" />
          ) : (
            <div className="style-upload-placeholder">
              <strong>Upload Photo</strong>
              <span>JPG / PNG · Stays in your browser</span>
            </div>
          )}
        </label>

        {analyzing && (
          <div className="bag-meta" style={{ marginTop: '8px' }}>
            Sampling tone and contrast…
          </div>
        )}

        {analysis && !analyzing && (
          <div className="style-analysis-bar">
            <span className="bag-meta">
              {analysis.detectedTone} · {analysis.contrastLabel}
            </span>
            <div className="style-swatch-row">
              {analysis.swatches.map((hex, i) => (
                <span
                  key={`${hex}-${i}`}
                  className="style-swatch-chip"
                  style={{ background: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
        )}

        {photoUrl && previewEntry && (
          <div className="style-composite-card">
            <div className="style-composite-head">
              <span>Photo Overlay Preview — {previewEntry.item.name}</span>
              <button
                type="button"
                className="tlink"
                style={{ fontSize: '11px' }}
                onClick={() => setPreviewEntry(null)}
              >
                Close
              </button>
            </div>
            <div className="style-composite-stage">
              <img src={photoUrl} alt="User portrait" className="style-composite-bg" />
              <div
                className="style-composite-garment"
                style={{
                  width: `${fitScale}%`,
                  top: `${fitY}%`,
                }}
              >
                <CropImage
                  look={previewEntry.look}
                  item={previewEntry.item}
                  multiplier={1}
                  preferPackshot={true}
                />
              </div>
            </div>
            <div className="style-composite-sliders">
              <label className="sg-field">
                <span>Fit Scale ({fitScale}%)</span>
                <input
                  type="range"
                  min={35}
                  max={95}
                  value={fitScale}
                  onChange={(e) => setFitScale(Number(e.target.value))}
                />
              </label>
              <label className="sg-field">
                <span>Torso Offset ({fitY}%)</span>
                <input
                  type="range"
                  min={8}
                  max={55}
                  value={fitY}
                  onChange={(e) => setFitY(Number(e.target.value))}
                />
              </label>
            </div>
            {tryOnNote && (
              <p className="bag-meta" style={{ marginTop: '6px' }}>
                {tryOnNote}
              </p>
            )}
          </div>
        )}

        <div className="sec-kicker" style={{ marginTop: '16px', marginBottom: '6px' }}>
          Department
        </div>
        <div className="filter-row">
          {(['MEN', 'WOMEN', 'KIDS'] as Department[]).map((d) => (
            <button
              key={d}
              type="button"
              className={`filter-pill${dept === d ? ' is-active' : ''}`}
              onClick={() => setDept(d)}
            >
              {d[0] + d.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="sec-kicker" style={{ marginTop: '14px', marginBottom: '6px' }}>
          Occasion
        </div>
        <div className="filter-row">
          {(
            [
              ['streetwear', 'Streetwear'],
              ['everyday', 'Everyday'],
              ['travel', 'Travel'],
              ['tailored', 'Tailored / Kurti'],
            ] as [Occasion, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`filter-pill${occasion === k ? ' is-active' : ''}`}
              onClick={() => setOccasion(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="sec-kicker" style={{ marginTop: '14px', marginBottom: '6px' }}>
          Palette Tone
        </div>
        <div className="filter-row">
          {(
            [
              ['auto', 'Auto'],
              ['cobalt', 'Cobalt & Ice'],
              ['earth', 'Sage & Bone'],
              ['mono', 'Obsidian'],
            ] as [TonePref, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`filter-pill${tonePref === k ? ' is-active' : ''}`}
              onClick={() => setTonePref(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="checkout-btn"
          style={{ marginTop: '16px' }}
          onClick={handleMatch}
        >
          Generate Outfit Match →
        </button>

        {results && (
          <div style={{ marginTop: '20px' }}>
            <div className="sec-kicker" style={{ marginBottom: '6px' }}>
              Recommended Kit
            </div>
            <p className="bag-meta" style={{ marginBottom: '12px' }}>
              {results.summary}
            </p>
            {results.entries.map(({ look, item }) => {
              const defSize = (item.sizes && item.sizes[1]) || item.sizes?.[0] || 'M';
              return (
                <div key={item.id} className="bag-row">
                  <button
                    type="button"
                    className="bag-thumb"
                    onClick={() => openQuickView(look, item)}
                  >
                    <CropImage look={look} item={item} multiplier={0.85} />
                  </button>
                  <div className="bag-info">
                    <button
                      type="button"
                      className="bag-name"
                      style={{ textAlign: 'left' }}
                      onClick={() => openQuickView(look, item)}
                    >
                      {item.name}
                    </button>
                    <div className="bag-meta">
                      {item.color} · {item.category}
                    </div>
                    <div className="bag-actions" style={{ gap: '12px', justifyContent: 'flex-start' }}>
                      <button
                        type="button"
                        className="tlink"
                        style={{ fontSize: '11.5px' }}
                        onClick={() => openQuickView(look, item)}
                      >
                        {item.tryOn ? 'Try On →' : 'Inspect →'}
                      </button>
                      {photoUrl && (
                        <button
                          type="button"
                          className="tlink"
                          style={{ fontSize: '11.5px', color: 'var(--blue-text)' }}
                          onClick={async () => {
                            const entry =
                              results.entries.find((r) => r.item.id === item.id) ?? null;
                            setPreviewEntry(entry);
                            const res = await requestTryOnComposite(
                              item.id,
                              item.img || look.img
                            );
                            setTryOnNote(
                              res?.message ||
                                'Adjust scale & torso sliders to preview placement on your photo.'
                            );
                          }}
                        >
                          Preview on Photo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="bag-right">
                    <span className="bag-line-price">
                      {formatPrice(item.price, currency)}
                    </span>
                    <button
                      type="button"
                      className="bag-remove"
                      onClick={(e) => {
                        addToBag(look, item, item.color, defSize);
                        launchFlyToBag(look, item, e.currentTarget, triggerBagLandBump);
                      }}
                    >
                      + Add ({defSize})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
