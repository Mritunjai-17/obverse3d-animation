import { CURRENCIES, IMG_H, IMG_W } from '@/constants/config';
import type { CurrencyCode, FigureGeometry, LookData, LookItem, TagSide } from '@/types';

export function formatPrice(usd: number, currency: CurrencyCode): string {
  const c = CURRENCIES[currency];
  const val = usd * c.rate;
  return (
    c.sym +
    val.toLocaleString('en-US', {
      minimumFractionDigits: c.dec,
      maximumFractionDigits: c.dec,
    })
  );
}

export function getLookTotal(look: LookData): number {
  return look.items.reduce((sum, item) => sum + item.price, 0);
}

export function computeFigureGeometry(
  look: LookData,
  vw: number,
  vh: number
): FigureGeometry {
  const isPhone = vw <= 640;
  const [x0, y0, x1, y1] = look.box;
  const bw = x1 - x0;
  const bh = y1 - y0;

  const targetSubjH = vh * (isPhone ? 0.6 : 0.8);
  let imgH = targetSubjH / bh;
  let imgW = imgH * (IMG_W / IMG_H);
  let subjW = imgW * bw;
  const maxSubjW = vw * (isPhone ? 0.62 : 0.5);

  if (subjW > maxSubjW) {
    const k = maxSubjW / subjW;
    imgW *= k;
    imgH *= k;
    subjW = maxSubjW;
  }

  const feetY = vh * (isPhone ? 0.78 : 0.905);
  const imgTop = feetY - imgH * y1;
  const imgLeft = vw * 0.5 - imgW * ((x0 + x1) / 2);

  const shadowW = subjW * 1.25;
  const shadowH = shadowW * 0.16;

  return {
    imgLeft,
    imgTop,
    imgW,
    imgH,
    subjW,
    shadowLeft: ((x0 + x1) / 2) * imgW,
    shadowTop: y1 * imgH,
    shadowW,
    shadowH,
  };
}

export function computeSpotPlacement(
  item: LookItem,
  geom: FigureGeometry,
  vw: number
): { side: TagSide; shift: number } {
  const isPhone = vw <= 640;
  const tagW = isPhone ? 150 : 186;
  const offset = isPhone ? 24 : 40;
  const margin = 12;

  const dotX = geom.imgLeft + item.x * geom.imgW;
  const fitsLeft = dotX - offset - tagW >= margin;
  const fitsRight = dotX + offset + tagW <= vw - margin;

  let side: TagSide = item.side;
  if (side === 'left' && !fitsLeft && fitsRight) side = 'right';
  else if (side === 'right' && !fitsRight && fitsLeft) side = 'left';

  let shift = 0;
  if (side === 'left') {
    const leftEdge = dotX - offset - tagW;
    if (leftEdge < margin) shift = leftEdge - margin;
  } else {
    const rightEdge = dotX + offset + tagW;
    if (rightEdge > vw - margin) shift = rightEdge - (vw - margin);
  }

  return { side, shift };
}
