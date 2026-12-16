import { ALL_ARCHIVE_ENTRIES, SIZES } from '@/constants/config';
import type { StockMap } from '@/services/apiClient';

/**
 * Deterministic initial per-item, per-size inventory counts so every
 * garment size shows realistic availability and updates live on checkout.
 */
export function buildInitialStock(): StockMap {
  const stock: StockMap = {};
  ALL_ARCHIVE_ENTRIES.forEach(({ item }, idx) => {
    const sizes = item.sizes ?? SIZES;
    const sizeMap: Record<string, number> = {};
    sizes.forEach((sz, sIdx) => {
      // Seed realistic inventory (1 to 9), leaving occasional scarce "1-2 left" sizes
      const hash = (idx * 7 + sIdx * 11 + item.code.charCodeAt(0)) % 9;
      sizeMap[sz] = hash === 0 ? 1 : hash === 1 ? 2 : hash + 2;
    });
    stock[item.id] = sizeMap;
  });
  return stock;
}
