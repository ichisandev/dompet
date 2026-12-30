const CACHE_TTL = 3600_000;
const RETRY_COOLDOWN = 60_000;
const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  IDR: 16000,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 155,
  SGD: 1.35,
  MYR: 4.7,
};

let rateCache: { base: string; rates: Record<string, number>; fetched: number } | null = null;
let inflight: Promise<void> | null = null;
let lastAttempt = 0;

async function refreshExchangeRates(base: string): Promise<void> {
  lastAttempt = Date.now();
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal: AbortSignal.timeout(4000),
    });
    const data = (await res.json()) as { rates?: Record<string, number> };
    if (data.rates) {
      rateCache = { base, rates: data.rates, fetched: Date.now() };
    }
  } catch {
  } finally {
    inflight = null;
  }
}

function triggerRefresh(base: string) {
  if (!inflight && Date.now() - lastAttempt >= RETRY_COOLDOWN) {
    inflight = refreshExchangeRates(base);
  }
}

triggerRefresh('USD');

export async function getExchangeRates(base = 'USD'): Promise<Record<string, number>> {
  const stale = !rateCache || rateCache.base !== base || Date.now() - rateCache.fetched >= CACHE_TTL;
  if (stale) triggerRefresh(base);
  return rateCache?.base === base ? rateCache.rates : FALLBACK_RATES;
}

export function convert(amount: number, from: string, to: string, rates: Record<string, number>): number {
  if (from === to) return amount;
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;
  return (amount / fromRate) * toRate;
}
