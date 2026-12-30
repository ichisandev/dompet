const CACHE_TTL = 30 * 60 * 1000;
const RETRY_COOLDOWN = 60 * 1000;

let cachedPrice: { buyback: number; buy: number; updatedAt: number } | null = null;
let inflight: Promise<void> | null = null;
let lastAttempt = 0;

async function refreshGoldPrice(): Promise<void> {
  lastAttempt = Date.now();
  try {
    // Akamai tarpits Node's default "node" User-Agent
    const res = await fetch('https://pegadaian.co.id/gold/prices/chart', {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    const json = (await res.json()) as any;

    let buy = 0;
    let buyback = 0;
    for (const grafik of json.data?.allGrafik || []) {
      const today = grafik.jsonFluktuasi?.priceList?.[0];
      if (!today) continue;
      const pricePerGram = Math.round(parseInt(today.harga) / parseFloat(today.unit));
      if (grafik.tipe === 'jual' && buy === 0) buy = pricePerGram;
      else if (grafik.tipe === 'beli' && buyback === 0) buyback = pricePerGram;
      if (buy > 0 && buyback > 0) break;
    }

    if (buyback > 0 || buy > 0) {
      cachedPrice = { buyback, buy: buy || buyback, updatedAt: Date.now() };
      console.log(`Gold price updated (Pegadaian): buy=${cachedPrice.buy}, buyback=${cachedPrice.buyback}`);
    }
  } catch (e) {
    console.error('Failed to fetch gold price:', e);
  } finally {
    inflight = null;
  }
}

function triggerRefresh() {
  if (!inflight && Date.now() - lastAttempt >= RETRY_COOLDOWN) {
    inflight = refreshGoldPrice();
  }
}

triggerRefresh();

export async function getGoldPrice(): Promise<{ buyback: number; buy: number }> {
  if (!cachedPrice || Date.now() - cachedPrice.updatedAt >= CACHE_TTL) {
    triggerRefresh();
  }
  if (cachedPrice) return { buyback: cachedPrice.buyback, buy: cachedPrice.buy };
  // shortcut: only cold boot before first quote waits (at most once); returns 0 if Pegadaian is unreachable
  if (inflight) await inflight;
  const latest = cachedPrice as { buyback: number; buy: number; updatedAt: number } | null;
  return latest ? { buyback: latest.buyback, buy: latest.buy } : { buyback: 0, buy: 0 };
}
