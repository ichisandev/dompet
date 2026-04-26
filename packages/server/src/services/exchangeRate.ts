// Simple exchange rate cache — fetches from a free API, caches for 1 hour
let rateCache: { rates: Record<string, number>; fetched: number } | null = null;

export async function getExchangeRates(base = 'USD'): Promise<Record<string, number>> {
  if (rateCache && Date.now() - rateCache.fetched < 3600_000) return rateCache.rates;
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    const data = await res.json();
    if (data.rates) {
      rateCache = { rates: data.rates, fetched: Date.now() };
      return data.rates;
    }
  } catch {}
  // Fallback rates if API is down
  return { USD: 1, IDR: 16000, EUR: 0.92, GBP: 0.79, JPY: 155, SGD: 1.35, MYR: 4.7 };
}

export function convert(amount: number, from: string, to: string, rates: Record<string, number>): number {
  if (from === to) return amount;
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;
  return amount / fromRate * toRate;
}
