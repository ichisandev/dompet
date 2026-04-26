import { Router } from 'express';
import { prisma } from '../db';
import { getCycleStartDay } from './settings';

export const budgetRouter = Router();

function getCycleDates(day: number) {
  const now = new Date();
  let start: Date, end: Date;
  if (now.getDate() >= day) {
    start = new Date(now.getFullYear(), now.getMonth(), day);
    end = new Date(now.getFullYear(), now.getMonth() + 1, day - 1, 23, 59, 59);
  } else {
    start = new Date(now.getFullYear(), now.getMonth() - 1, day);
    end = new Date(now.getFullYear(), now.getMonth(), day - 1, 23, 59, 59);
  }
  return { start, end };
}

budgetRouter.get('/', async (_req, res) => {
  const { start: startOfMonth, end: endOfMonth } = getCycleDates(getCycleStartDay());

  const budgets = await prisma.budget.findMany({
    include: { categories: { include: { category: true } } },
  });

  const result = await Promise.all(budgets.map(async (b) => {
    const catIds = b.categories.map((c) => c.categoryId);
    const agg = await prisma.transaction.aggregate({
      where: {
        categoryId: { in: catIds },
        type: 'Expenses',
        deletedAt: null,
        date: { gte: startOfMonth, lte: endOfMonth },
        account: { hidden: false },
      },
      _sum: { amount: true },
    });
    const spent = Math.abs(agg._sum.amount || 0);
    const percent = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
    return {
      ...b,
      categoryNames: b.categories.map((c) => c.category.name),
      spent,
      percent,
      exceeded: percent >= b.threshold,
    };
  }));

  res.json(result);
});

budgetRouter.get('/suggestions', async (_req, res) => {
  // Average monthly spending per category over last 3 months
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const result = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { deletedAt: null, type: 'Expenses', transfer: false, date: { gte: threeMonthsAgo }, account: { hidden: false } },
    _sum: { amount: true },
  });
  const catIds = result.map(r => r.categoryId);
  const cats = await prisma.category.findMany({ where: { id: { in: catIds } } });
  const catMap = new Map(cats.map(c => [c.id, c.name]));
  const suggestions = result
    .map(r => ({ category: catMap.get(r.categoryId), categoryId: r.categoryId, monthlyAvg: Math.round(Math.abs(r._sum.amount || 0) / 3), suggested: Math.round(Math.abs(r._sum.amount || 0) / 3 * 1.1) }))
    .filter(s => s.monthlyAvg > 0)
    .sort((a, b) => b.monthlyAvg - a.monthlyAvg);
  res.json(suggestions);
});

budgetRouter.post('/', async (req, res) => {
  const { name, amount, threshold, categoryIds } = req.body;
  const budget = await prisma.budget.create({
    data: {
      name,
      amount,
      threshold: threshold ?? 80,
      categories: { create: categoryIds.map((categoryId: string) => ({ categoryId })) },
    },
    include: { categories: { include: { category: true } } },
  });
  res.status(201).json(budget);
});

budgetRouter.put('/:id', async (req, res) => {
  const { name, amount, threshold, categoryIds } = req.body;
  const data: any = {};
  if (name != null) data.name = name;
  if (amount != null) data.amount = amount;
  if (threshold != null) data.threshold = threshold;
  if (categoryIds) {
    await prisma.budgetCategory.deleteMany({ where: { budgetId: req.params.id } });
    data.categories = { create: categoryIds.map((categoryId: string) => ({ categoryId })) };
  }
  const budget = await prisma.budget.update({
    where: { id: req.params.id },
    data,
    include: { categories: { include: { category: true } } },
  });
  res.json(budget);
});

budgetRouter.delete('/:id', async (req, res) => {
  await prisma.budget.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});
