import type { OrderRecord, UserProfile } from '@/types';

export type StockMap = Record<string, Record<string, number>>;

async function requestJson<T>(
  url: string,
  options?: RequestInit,
  timeoutMs = 1500
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkApiHealth() {
  return requestJson<{
    ok: boolean;
    integrations?: {
      openaiVision: boolean;
      replicateTryOn: boolean;
      stripePayments: boolean;
    };
  }>('/api/health');
}

export async function syncRemoteStock(initialStock: StockMap) {
  const existing = await requestJson<{ stock: StockMap }>('/api/stock');
  if (!existing) return null;
  if (Object.keys(existing.stock || {}).length === 0) {
    const seeded = await requestJson<{ stock: StockMap }>('/api/stock/seed', {
      method: 'POST',
      body: JSON.stringify({ stock: initialStock }),
    });
    return seeded?.stock ?? null;
  }
  return existing.stock;
}

export async function syncSessionRemote(profile: UserProfile) {
  return requestJson<{ user: UserProfile & { id: string; signedInAt: string }; token: string }>(
    '/api/auth/session',
    {
      method: 'POST',
      body: JSON.stringify(profile),
    }
  );
}

export async function submitOrderRemote(order: OrderRecord) {
  return requestJson<{ order: OrderRecord; stock: StockMap }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
}

export async function requestTryOnComposite(itemId: string, garmentUrl: string, photoDataUrl?: string) {
  return requestJson<{ mode: string; message: string }>('/api/tryon', {
    method: 'POST',
    body: JSON.stringify({ itemId, garmentUrl, photoDataUrl }),
  });
}
