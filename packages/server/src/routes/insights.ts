import { Router } from 'express';
import { generateWeeklyInsights } from '../services/insights';

export const insightsRouter = Router();

let cache: { data: any; expiry: number } | null = null;

insightsRouter.get('/weekly', async (_req, res) => {
  try {
    if (cache && Date.now() < cache.expiry) return res.json(cache.data);
    const data = await generateWeeklyInsights();
    cache = { data, expiry: Date.now() + 3600_000 };
    res.json(data);
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to generate insights' });
  }
});
