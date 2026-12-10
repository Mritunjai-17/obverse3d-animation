import { useEffect } from 'react';
import { CURRENCIES } from '@/constants/config';
import { useAppStore } from '@/store/useAppStore';

/**
 * Animates every visible `[data-usd]` element from the old currency rate
 * to the new currency rate over 900ms using ease-out quart.
 */
export function useCurrencyAnimation() {
  const prevCurrency = useAppStore((s) => s.prevCurrency);
  const currency = useAppStore((s) => s.currency);
  const currencyTick = useAppStore((s) => s.currencyTick);

  useEffect(() => {
    if (currencyTick === 0) return;

    const oldRate = CURRENCIES[prevCurrency].rate;
    const newRate = CURRENCIES[currency].rate;
    const { sym, dec } = CURRENCIES[currency];
    const targets = [...document.querySelectorAll<HTMLElement>('[data-usd]')];
    const startT = performance.now();
    const dur = 900;
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startT) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      const rate = oldRate + (newRate - oldRate) * eased;

      for (const el of targets) {
        const usd = Number(el.dataset.usd);
        if (!Number.isFinite(usd)) continue;
        el.textContent =
          sym +
          (usd * rate).toLocaleString('en-US', {
            minimumFractionDigits: dec,
            maximumFractionDigits: dec,
          });
      }

      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [currencyTick, prevCurrency, currency]);
}
