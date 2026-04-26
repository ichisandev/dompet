import { Router } from 'express';
import { prisma } from '../db';

export const transferRouter = Router();

transferRouter.post('/', async (req, res) => {
  const { fromAccountId, toAccountId, amount, note, date } = req.body;
  if (!fromAccountId || !toAccountId || !amount) {
    return res.status(400).json({ error: 'fromAccountId, toAccountId, and amount are required' });
  }

  // Find or create a Transfer category
  let category = await prisma.category.findUnique({ where: { name: 'Transfer' } });
  if (!category) {
    category = await prisma.category.create({ data: { name: 'Transfer', isCustom: true } });
  }

  const txDate = date ? new Date(date) : new Date();
  const [debit, credit] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        accountId: fromAccountId, categoryId: category.id,
        amount: -Math.abs(amount), type: 'Expenses',
        note: note || 'Transfer', date: txDate, transfer: true,
      },
      include: { account: true, category: true },
    }),
    prisma.transaction.create({
      data: {
        accountId: toAccountId, categoryId: category.id,
        amount: Math.abs(amount), type: 'Income',
        note: note || 'Transfer', date: txDate, transfer: true,
      },
      include: { account: true, category: true },
    }),
  ]);

  res.status(201).json({ debit, credit });
});
