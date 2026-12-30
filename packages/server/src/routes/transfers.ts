import { Router } from 'express';
import { prisma } from '../db';

export const transferRouter = Router();

transferRouter.post('/', async (req, res) => {
  const { fromAccountId, toAccountId, amount, note, date } = req.body;
  const numericAmount = Number(amount);
  if (!fromAccountId || !toAccountId || amount === undefined || amount === null || amount === '' || !Number.isFinite(numericAmount) || numericAmount === 0) {
    return res.status(400).json({ error: 'fromAccountId, toAccountId, and non-zero amount are required' });
  }

  if (fromAccountId === toAccountId) {
    return res.status(400).json({ error: 'Source and destination accounts must be different' });
  }

  const txDate = date ? new Date(date) : new Date();
  if (Number.isNaN(txDate.getTime())) {
    return res.status(400).json({ error: 'Invalid date' });
  }

  const [fromAccount, toAccount] = await Promise.all([
    prisma.account.findFirst({ where: { id: fromAccountId, deletedAt: null } }),
    prisma.account.findFirst({ where: { id: toAccountId, deletedAt: null } }),
  ]);
  if (!fromAccount) {
    return res.status(400).json({ error: 'Source account does not exist or has been deleted' });
  }
  if (!toAccount) {
    return res.status(400).json({ error: 'Destination account does not exist or has been deleted' });
  }

  // Find or create a Transfer category
  let category = await prisma.category.findUnique({ where: { name: 'Transfer' } });
  if (!category) {
    category = await prisma.category.create({ data: { name: 'Transfer', isCustom: true } });
  }

  const [debit, credit] = await prisma.$transaction(async (tx) => {
    const createdDebit = await tx.transaction.create({
      data: {
        accountId: fromAccountId,
        categoryId: category.id,
        amount: -Math.abs(numericAmount),
        type: 'Expenses',
        note: note || 'Transfer',
        date: txDate,
        transfer: true,
      },
    });

    const createdCredit = await tx.transaction.create({
      data: {
        accountId: toAccountId,
        categoryId: category.id,
        amount: Math.abs(numericAmount),
        type: 'Income',
        note: note || 'Transfer',
        date: txDate,
        transfer: true,
        pairedTransactionId: createdDebit.id,
      },
      include: { account: true, category: true },
    });

    const updatedDebit = await tx.transaction.update({
      where: { id: createdDebit.id },
      data: { pairedTransactionId: createdCredit.id },
      include: { account: true, category: true },
    });

    return [updatedDebit, createdCredit] as const;
  });

  res.status(201).json({ debit, credit });
});
