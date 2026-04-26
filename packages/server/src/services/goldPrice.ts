let cachedPrice: { buyback: number; buy: number; updatedAt: number } | null = null;
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

export async function getGoldPrice(): Promise<{ buyback: number; buy: number }> {
  if (cachedPrice && Date.now() - cachedPrice.updatedAt < CACHE_TTL) {
    return { buyback: cachedPrice.buyback, buy: cachedPrice.buy };
  }

  try {
    const res = await fetch('https://harga-emas.org');
    const html = await res.text();

    const buybackMatch = html.match(/pembelian kembali[^R]*Rp([\d.]+)/);
    const buyback = buybackMatch ? parseInt(buybackMatch[1].replace(/\./g, '')) : 0;

    // Antam 1 gram: find "children":1} then first price pattern X.XXX.XXX
    const buyMatch = html.match(/children.{0,5}:1\}.{0,300}?([\d]+\.[\d]+\.[\d]{3})/);
    const buy = buyMatch ? parseInt(buyMatch[1].replace(/\./g, '')) : 0;

    if (buyback > 0 || buy > 0) {
      cachedPrice = { buyback, buy: buy || buyback, updatedAt: Date.now() };
      console.log(`Gold price updated: buy=${cachedPrice.buy}, buyback=${cachedPrice.buyback}`);
      return { buyback: cachedPrice.buyback, buy: cachedPrice.buy };
    }
  } catch (e) {
    console.error('Failed to fetch gold price:', e);
  }

  if (cachedPrice) return { buyback: cachedPrice.buyback, buy: cachedPrice.buy };
  return { buyback: 0, buy: 0 };
}
