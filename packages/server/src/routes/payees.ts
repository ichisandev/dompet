import { Router } from 'express';
import { prisma } from '../db';

export const payeesRouter = Router();

// List unique payees with total spent/received
payeesRouter.get('/', async (_req, res) => {
  const result = await prisma.transaction.groupBy({
    by: ['payee'],
    where: { deletedAt: null, payee: { not: '' } },
    _sum: { amount: true },
    _count: true,
    orderBy: { _count: { payee: 'desc' } },
  });
  res.json(result.map(r => ({
    name: r.payee,
    total: r._sum.amount || 0,
    count: r._count,
  })));
});

// Get transactions for a specific payee
payeesRouter.get('/:name/transactions', async (req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: null, payee: decodeURIComponent(req.params.name) },
    include: { account: true, category: true },
    orderBy: { date: 'desc' },
    take: 50,
  });
  res.json(transactions);
});
