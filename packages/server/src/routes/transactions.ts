import { Router } from 'express';
import { prisma } from '../db';
import { createTransactionSchema, updateTransactionSchema } from '@dompet/shared';
import { Prisma } from '@prisma/client';

export const transactionsRouter = Router();

transactionsRouter.get('/', async (req, res) => {
  const { accountId, categoryId, labelId, type, startDate, endDate, search, minAmount, maxAmount, page = '1', limit = '50', sort = 'date', order = 'desc' } = req.query as Record<string, string>;

  const where: Prisma.TransactionWhereInput = { deletedAt: null };
  if (accountId) where.accountId = accountId;
  if (categoryId) where.categoryId = categoryId;
  if (type) where.type = type;
  if (search) where.note = { contains: search };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) (where.date as Prisma.DateTimeFilter).gte = new Date(startDate);
    if (endDate) (where.date as Prisma.DateTimeFilter).lte = new Date(endDate);
  }
  if (minAmount || maxAmount) {
    where.amount = {};
    if (minAmount) (where.amount as Prisma.FloatFilter).gte = parseFloat(minAmount);
    if (maxAmount) (where.amount as Prisma.FloatFilter).lte = parseFloat(maxAmount);
  }
  if (labelId) where.labels = { some: { labelId } };

  const take = Math.min(parseInt(limit) || 50, 200);
  const skip = ((parseInt(page) || 1) - 1) * take;

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { account: true, category: true, labels: { include: { label: true } } },
      orderBy: { [sort]: order },
      take,
      skip,
    }),
    prisma.transaction.count({ where }),
  ]);

  res.json({ data: transactions, total, page: parseInt(page) || 1, totalPages: Math.ceil(total / take) });
});

transactionsRouter.get('/trash', async (req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { deletedAt: { not: null } },
    include: { account: true, category: true },
    orderBy: { deletedAt: 'desc' },
    take: 100,
  });
  res.json(transactions);
});

transactionsRouter.patch('/:id/restore', async (req, res) => {
  const existing = await prisma.transaction.findUnique({ where: { id: req.params.id }, select: { pairedTransactionId: true } });
  const idsToRestore = [req.params.id];
  if (existing?.pairedTransactionId) idsToRestore.push(existing.pairedTransactionId);

  await prisma.transaction.updateMany({
    where: { id: { in: idsToRestore } },
    data: { deletedAt: null },
  });
  const tx = await prisma.transaction.findUnique({
    where: { id: req.params.id },
    include: { account: true, category: true },
  });
  res.json(tx);
});

transactionsRouter.get('/export', async (req, res) => {
  const { accountId, categoryId, type, startDate, endDate } = req.query as Record<string, string>;
  const where: Prisma.TransactionWhereInput = { deletedAt: null };
  if (accountId) where.accountId = accountId;
  if (categoryId) where.categoryId = categoryId;
  if (type) where.type = type;
  if (startDate || endDate) {
    where.date = {};
    if (startDate) (where.date as Prisma.DateTimeFilter).gte = new Date(startDate);
    if (endDate) (where.date as Prisma.DateTimeFilter).lte = new Date(endDate);
  }
  const transactions = await prisma.transaction.findMany({
    where, include: { account: true, category: true },
    orderBy: { date: 'desc' },
  });
  const header = 'Date,Account,Category,Type,Amount,Note,Payee\n';
  const rows = transactions.map(t => {
    const date = new Date(t.date).toISOString().slice(0, 10);
    const note = `"${(t.note || '').replace(/"/g, '""')}"`;
    const payee = `"${(t.payee || '').replace(/"/g, '""')}"`;
    return `${date},${t.account?.name},${t.category?.name},${t.type},${t.amount},${note},${payee}`;
  }).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=dompet-export.csv');
  res.send(header + rows);
});

transactionsRouter.post('/split', async (req, res) => {
  const { accountId, date, note, type, splits } = req.body;
  if (!splits?.length) return res.status(400).json({ error: 'splits required' });
  const txs = await prisma.$transaction(
    splits.map((s: { categoryId: string; amount: number }) =>
      prisma.transaction.create({
        data: {
          accountId, categoryId: s.categoryId,
          amount: type === 'Expenses' ? -Math.abs(s.amount) : Math.abs(s.amount),
          type, note: note || '', date: new Date(date),
        },
        include: { account: true, category: true },
      })
    )
  );
  res.status(201).json(txs);
});

transactionsRouter.post('/', async (req, res) => {
  const { labelIds, ...data } = createTransactionSchema.parse(req.body);

  // Safeguard: verify account exists and is not soft-deleted
  const account = await prisma.account.findFirst({
    where: { id: data.accountId, deletedAt: null },
  });
  if (!account) {
    return res.status(400).json({ error: 'Selected account does not exist or has been deleted' });
  }

  // Safeguard: verify category exists
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    return res.status(400).json({ error: 'Selected category does not exist' });
  }
  const txDate = new Date(data.date);

  // Dedup: check for identical transaction within 1 minute
  const existing = await prisma.transaction.findFirst({
    where: {
      accountId: data.accountId, amount: data.amount, note: data.note || '',
      date: { gte: new Date(txDate.getTime() - 60000), lte: new Date(txDate.getTime() + 60000) },
      deletedAt: null,
    },
  });
  if (existing) return res.status(200).json({ ...existing, duplicate: true });

  const transaction = await prisma.transaction.create({
    data: {
      ...data,
      id: data.id || undefined,
      date: new Date(data.date),
      labels: labelIds.length ? { create: labelIds.map((labelId) => ({ labelId })) } : undefined,
    },
    include: { account: true, category: true, labels: { include: { label: true } } },
  });

  // Check budget alerts
  const budgetAlerts: any[] = [];
  if (data.type === 'Expenses') {
    const linked = await prisma.budgetCategory.findMany({
      where: { categoryId: data.categoryId },
      include: { budget: { include: { categories: true } } },
    });
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    for (const { budget } of linked) {
      const catIds = budget.categories.map((c) => c.categoryId);
      const agg = await prisma.transaction.aggregate({
        where: { categoryId: { in: catIds }, type: 'Expenses', deletedAt: null, date: { gte: start, lte: end } },
        _sum: { amount: true },
      });
      const spent = Math.abs(agg._sum.amount || 0);
      const percent = Math.round((spent / budget.amount) * 100);
      if (percent >= budget.threshold) {
        budgetAlerts.push({ name: budget.name, spent, limit: budget.amount, percent });
      }
    }
  }

  res.status(201).json({ ...transaction, budgetAlerts: budgetAlerts.length ? budgetAlerts : null });

  // Send push notifications for budget alerts
  if (budgetAlerts.length) {
    try {
      const { getPushTokens } = await import('./settings');
      const tokens = getPushTokens();
      for (const token of tokens) {
        fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: token, sound: 'default', title: '⚠️ Budget Alert',
            body: budgetAlerts.map(a => `${a.name}: ${a.percent}%`).join(', '),
          }),
        }).catch(() => {});
      }
    } catch {}
  }
});

transactionsRouter.put('/:id', async (req, res) => {
  const { labelIds, expectedUpdatedAt, ...data } = updateTransactionSchema.parse(req.body);

  // Conflict detection: reject if server version is newer
  if (expectedUpdatedAt) {
    const current = await prisma.transaction.findUnique({ where: { id: req.params.id }, select: { updatedAt: true } });
    if (current && new Date(current.updatedAt).getTime() > new Date(expectedUpdatedAt).getTime()) {
      return res.status(409).json({ error: 'Conflict: transaction was modified since your last sync', serverUpdatedAt: current.updatedAt });
    }
  }

  const updateData: Prisma.TransactionUpdateInput = { ...data };
  if (data.date) updateData.date = new Date(data.date);
  if (labelIds) {
    await prisma.transactionLabel.deleteMany({ where: { transactionId: req.params.id } });
    updateData.labels = { create: labelIds.map((labelId) => ({ labelId })) };
  }
  const transaction = await prisma.transaction.update({
    where: { id: req.params.id },
    data: updateData,
    include: { account: true, category: true, labels: { include: { label: true } } },
  });
  res.json(transaction);
});

transactionsRouter.delete('/:id', async (req, res) => {
  const existing = await prisma.transaction.findUnique({ where: { id: req.params.id }, select: { pairedTransactionId: true } });
  const idsToDelete = [req.params.id];
  if (existing?.pairedTransactionId) idsToDelete.push(existing.pairedTransactionId);

  const now = new Date();
  await prisma.transaction.updateMany({ where: { id: { in: idsToDelete } }, data: { deletedAt: now } });
  res.json({ success: true, ids: idsToDelete });
});

transactionsRouter.post('/bulk', async (req, res) => {
  const { ids, action, categoryId } = req.body;
  if (!ids?.length) return res.status(400).json({ error: 'ids required' });
  if (action === 'delete') {
    await prisma.transaction.updateMany({ where: { id: { in: ids } }, data: { deletedAt: new Date() } });
    res.json({ ok: true, affected: ids.length });
  } else if (action === 'recategorize' && categoryId) {
    await prisma.transaction.updateMany({ where: { id: { in: ids } }, data: { categoryId } });
    res.json({ ok: true, affected: ids.length });
  } else {
    res.status(400).json({ error: 'action must be delete or recategorize' });
  }
});
