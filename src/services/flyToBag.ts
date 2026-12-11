import { EASE } from '@/constants/config';
import type { LookData, LookItem } from '@/types';

export function launchFlyToBag(
  look: LookData,
  item: LookItem,
  sourceEl: HTMLElement | null,
  onLand: () => void
) {
  const qvOpen = document.querySelector('.qv-stage-overlay.is-open');
  const qvBag = qvOpen ? document.getElementById('qvBagBtn') : null;
  const bagBtn = qvBag || document.getElementById('btnBag');
  const bagRect = bagBtn
    ? bagBtn.getBoundingClientRect()
    : { left: window.innerWidth - 60, top: 24, width: 40, height: 20 };

  const srcRect = sourceEl
    ? sourceEl.getBoundingClientRect()
    : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };

  const sx = srcRect.left + srcRect.width / 2 - 60;
  const sy = srcRect.top + srcRect.height / 2 - 75;
  const ex = bagRect.left + bagRect.width / 2 - 60;
  const ey = bagRect.top + bagRect.height / 2 - 75;
  const mx = (sx + ex) / 2;
  const my = Math.min(sy, ey) - 120;

  const clone = document.createElement('div');
  clone.className = 'fly-clone';

  if (item.tryOn?.packshot) {
    const { sheet, sheetSize, x, y, w, h } = item.tryOn.packshot;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'width:100%;height:100%;display:grid;place-items:center;';
    const box = document.createElement('div');
    box.style.cssText = `position:relative;aspect-ratio:${w}/${h};width:82%;max-height:86%;overflow:hidden;`;
    const img = document.createElement('img');
    img.src = sheet;
    img.alt = '';
    img.style.cssText = `position:absolute;left:${(-x / w) * 100}%;top:${(-y / h) * 100}%;width:${(sheetSize / w) * 100}%;height:${(sheetSize / h) * 100}%;max-width:none;pointer-events:none;`;
    box.appendChild(img);
    wrap.appendChild(box);
    clone.appendChild(wrap);
  } else {
    const img = document.createElement('img');
    img.className = 'crop-img';
    img.src = item.img || look.img;
    img.alt = '';
    if (item.img) {
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.left = '0';
      img.style.top = '0';
      img.style.objectFit = 'cover';
    } else {
      img.style.width = `${item.z * 0.8 * 100}%`;
      img.style.transform = `translate(${-item.x * 100}%, ${-item.y * 100}%)`;
    }
    clone.appendChild(img);
  }

  document.body.appendChild(clone);

  const anim = clone.animate(
    [
      {
        transform: `translate3d(${sx}px, ${sy}px, 0) scale(1) rotate(0deg)`,
        borderRadius: '0px',
        offset: 0,
      },
      {
        transform: `translate3d(${mx}px, ${my}px, 0) scale(.7) rotate(-8deg)`,
        borderRadius: '6px',
        offset: 0.45,
      },
      {
        transform: `translate3d(${ex}px, ${ey}px, 0) scale(.08) rotate(0deg)`,
        borderRadius: '50%',
        offset: 1,
      },
    ],
    {
      duration: 950,
      easing: 'cubic-bezier(.5,0,.3,1)',
      fill: 'forwards',
    }
  );

  anim.onfinish = () => {
    clone.remove();
    onLand();
  };
}

export function triggerBagLandBump() {
  window.dispatchEvent(new CustomEvent('obverse:bag-land'));
}

export function getEase() {
  return EASE;
}
