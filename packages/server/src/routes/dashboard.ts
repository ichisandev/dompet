import { Router } from 'express';
import { prisma } from '../db';
import { dashboardQuerySchema } from '@dompet/shared';
import { getGoldPrice } from '../services/goldPrice';
import { getExchangeRates, convert } from '../services/exchangeRate';

export const dashboardRouter = Router();

const hiddenFilter = { account: { hidden: false } };
const noTransfers = { transfer: false };

dashboardRouter.get('/balances', async (req, res) => {
  const accounts = await prisma.account.findMany({ where: { deletedAt: null } });
  const goldPrice = await getGoldPrice();
  const rates = await getExchangeRates();
  const targetCurrency = (req.query.currency as string) || 'IDR';
  const balances = await Promise.all(
    accounts.map(async (a) => {
      const result = await prisma.transaction.aggregate({
        where: { accountId: a.id, deletedAt: null },
        _sum: { amount: true },
      });
      const rawBalance = a.initialBalance + (result._sum.amount || 0);
      const isGold = a.assetType === 'gold';
      const nativeBalance = isGold ? rawBalance * goldPrice.buyback : rawBalance;
      const convertedBalance = convert(nativeBalance, a.currency, targetCurrency, rates);
      return {
        ...a,
        balance: nativeBalance,
        convertedBalance: Math.round(convertedBalance),
        ...(isGold && { grams: rawBalance, goldPrice: goldPrice.buyback }),
      };
    })
  );
  res.json(balances);
});

dashboardRouter.get('/expense-structure', async (req, res) => {
  const { startDate, endDate } = dashboardQuerySchema.parse(req.query);
  const where: any = { deletedAt: null, type: 'Expenses', ...hiddenFilter, ...noTransfers };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }
  const result = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where,
    _sum: { amount: true },
    orderBy: { _sum: { amount: 'asc' } },
  });
  const categories = await prisma.category.findMany({ where: { id: { in: result.map((r) => r.categoryId) } } });
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  res.json(result.map((r) => ({ category: catMap.get(r.categoryId), categoryId: r.categoryId, total: Math.abs(r._sum.amount || 0) })));
});

dashboardRouter.get('/cashflow', async (req, res) => {
  const { startDate, endDate, granularity } = dashboardQuerySchema.parse(req.query);
  const where: any = { deletedAt: null, ...hiddenFilter, ...noTransfers };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }
  const transactions = await prisma.transaction.findMany({ where, select: { amount: true, type: true, date: true }, orderBy: { date: 'asc' } });

  const buckets = new Map<string, { income: number; expenses: number }>();
  for (const t of transactions) {
    const d = new Date(t.date);
    let key: string;
    if (granularity === 'weekly') {
      const day = d.getDay();
      const monday = new Date(d);
      monday.setDate(d.getDate() - ((day + 6) % 7));
      key = monday.toISOString().slice(0, 10);
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }
    if (!buckets.has(key)) buckets.set(key, { income: 0, expenses: 0 });
    const b = buckets.get(key)!;
    if (t.type === 'Income') b.income += t.amount;
    else b.expenses += Math.abs(t.amount);
  }

  res.json([...buckets.entries()].map(([period, data]) => ({ period, ...data })));
});

dashboardRouter.get('/recent', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: null, ...hiddenFilter },
    include: { account: true, category: true, labels: { include: { label: true } } },
    orderBy: { date: 'desc' },
    take: limit,
  });
  res.json(transactions);
});

dashboardRouter.get('/daily-spending', async (_req, res) => {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: null, type: 'Expenses', transfer: false, date: { gte: ninetyDaysAgo }, account: { hidden: false } },
    select: { amount: true, date: true },
  });
  const days = new Map<string, number>();
  for (const t of transactions) {
    const key = new Date(t.date).toISOString().slice(0, 10);
    days.set(key, (days.get(key) || 0) + Math.abs(t.amount));
  }
  res.json([...days.entries()].map(([date, total]) => ({ date, total })).sort((a, b) => a.date.localeCompare(b.date)));
});

dashboardRouter.get('/savings-rate', async (_req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: null, transfer: false, account: { hidden: false } },
    select: { amount: true, type: true, date: true },
    orderBy: { date: 'asc' },
  });
  const buckets = new Map<string, { income: number; expenses: number }>();
  for (const t of transactions) {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!buckets.has(key)) buckets.set(key, { income: 0, expenses: 0 });
    const b = buckets.get(key)!;
    if (t.type === 'Income') b.income += t.amount;
    else b.expenses += Math.abs(t.amount);
  }
  res.json([...buckets.entries()].map(([period, { income, expenses }]) => ({
    period, income, expenses, saved: income - expenses,
    rate: income > 0 ? Math.round(((income - expenses) / income) * 100) : 0,
  })));
});

dashboardRouter.get('/trends', async (_req, res) => {
  const { getCycleStartDay } = await import('./settings');
  const day = getCycleStartDay();
  const now = new Date();
  const d = now.getDate();
  const thisStart = d >= day
    ? new Date(now.getFullYear(), now.getMonth(), day)
    : new Date(now.getFullYear(), now.getMonth() - 1, day);
  const lastStart = new Date(thisStart.getFullYear(), thisStart.getMonth() - 1, day);
  const lastEnd = new Date(thisStart.getTime() - 1);

  const [thisMonth, lastMonth] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['categoryId'], where: { deletedAt: null, type: 'Expenses', transfer: false, date: { gte: thisStart }, account: { hidden: false } },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'], where: { deletedAt: null, type: 'Expenses', transfer: false, date: { gte: lastStart, lte: lastEnd }, account: { hidden: false } },
      _sum: { amount: true },
    }),
  ]);

  const catIds = [...new Set([...thisMonth.map(r => r.categoryId), ...lastMonth.map(r => r.categoryId)])];
  const cats = await prisma.category.findMany({ where: { id: { in: catIds } } });
  const catMap = new Map(cats.map(c => [c.id, c.name]));

  const thisMap = new Map(thisMonth.map(r => [r.categoryId, Math.abs(r._sum.amount || 0)]));
  const lastMap = new Map(lastMonth.map(r => [r.categoryId, Math.abs(r._sum.amount || 0)]));

  const trends = catIds.map(id => {
    const current = thisMap.get(id) || 0;
    const previous = lastMap.get(id) || 0;
    const change = previous > 0 ? Math.round(((current - previous) / previous) * 100) : (current > 0 ? 100 : 0);
    return { category: catMap.get(id), categoryId: id, current, previous, change };
  }).filter(t => t.current > 0 || t.previous > 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

  res.json(trends);
});

dashboardRouter.get('/networth', async (_req, res) => {
  const accounts = await prisma.account.findMany({ where: { deletedAt: null } });
  const initialTotal = accounts.reduce((s, a) => s + a.initialBalance, 0);
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: null },
    select: { amount: true, date: true },
    orderBy: { date: 'asc' },
  });
  if (!transactions.length) return res.json([]);

  // Group by month, compute running total
  const buckets = new Map<string, number>();
  let running = initialTotal;
  for (const t of transactions) {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    running += t.amount;
    buckets.set(key, running);
  }
  res.json([...buckets.entries()].map(([period, balance]) => ({ period, balance: Math.round(balance) })));
});

dashboardRouter.get('/summary', async (req, res) => {
  const { startDate, endDate } = dashboardQuerySchema.parse(req.query);
  const where: any = { deletedAt: null, ...hiddenFilter, ...noTransfers };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }
  const [income, expenses] = await Promise.all([
    prisma.transaction.aggregate({ where: { ...where, type: 'Income' }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { ...where, type: 'Expenses' }, _sum: { amount: true } }),
  ]);
  const inc = income._sum.amount || 0;
  const exp = expenses._sum.amount || 0;
  res.json({ income: inc, expenses: Math.abs(exp), net: inc + exp });
});
