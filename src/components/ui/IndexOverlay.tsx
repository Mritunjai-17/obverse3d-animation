import { LOOKS } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

interface IndexOverlayProps {
  onSelectLook: (index: number) => void;
}

export function IndexOverlay({ onSelectLook }: IndexOverlayProps) {
  const view = useAppStore((s) => s.view);
  const activeOverlay = useAppStore((s) => s.activeOverlay);
  const currentIndex = useAppStore((s) => s.currentIndex);
  const closeOverlays = useAppStore((s) => s.closeOverlays);

  const isOpen = activeOverlay === 'index';

  return (
    <section
      className={`index-ov${isOpen ? ' is-open' : ''}`}
      aria-label="Collab index"
    >
      <div className="index-head">
        <span>Index — AW26 / SS27 collaborations</span>
        <button
          type="button"
          className="close-btn"
          aria-label="Close"
          onClick={closeOverlays}
        >
          ×
        </button>
      </div>

      <div className="index-grid">
        {LOOKS.map((look, i) => (
          <button
            key={look.id}
            type="button"
            className={`index-card${i === currentIndex ? ' is-active' : ''}`}
            data-cur="View"
            onClick={() => {
              closeOverlays();
              if (view !== 'home' || i !== currentIndex) onSelectLook(i);
            }}
          >
            <div className="index-fig-box">
              <img
                src={look.img}
                alt={look.collab}
                style={{ transitionDelay: `${i * 70}ms` }}
              />
            </div>
            <div
              className="index-meta"
              style={{ transitionDelay: `${i * 70 + 180}ms` }}
            >
              <div className="index-num">0{i + 1}</div>
              <div className="index-title">{look.collab}</div>
              <div className="index-sub">
                {look.season} · {look.items.length} pcs
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
