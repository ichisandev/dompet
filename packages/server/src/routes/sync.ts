import { Router } from 'express';
import { prisma } from '../db';

export const syncRouter = Router();

// GET /api/sync?since=<ISO_TIMESTAMP>
syncRouter.get('/', async (req, res) => {
  const sinceStr = req.query.since as string | undefined;
  const since = sinceStr ? new Date(sinceStr) : null;
  const currentSyncTime = new Date().toISOString();

  const txWhere = since
    ? { updatedAt: { gte: since } }
    : {};

  const [accounts, categories, labels, transactions] = await Promise.all([
    prisma.account.findMany(),
    prisma.category.findMany(),
    prisma.label.findMany(),
    prisma.transaction.findMany({
      where: txWhere,
      include: { labels: { select: { labelId: true } } },
      orderBy: { updatedAt: 'asc' },
      take: 1000,
    }),
  ]);

  res.json({
    syncTimestamp: currentSyncTime,
    accounts,
    categories,
    labels,
    transactions: transactions.map((t) => ({
      ...t,
      labelIds: t.labels.map((l) => l.labelId),
    })),
  });
});
