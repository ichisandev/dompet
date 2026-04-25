import { Router } from 'express';
import { prisma } from '../db';
import { createTransactionSchema, updateTransactionSchema } from '@dompet/shared';
import { Prisma } from '@prisma/client';

export const transactionsRouter = Router();

transactionsRouter.get('/', async (req, res) => {
  const { accountId, categoryId, labelId, type, startDate, endDate, search, page = '1', limit = '50', sort = 'date', order = 'desc' } = req.query as Record<string, string>;

  const where: Prisma.TransactionWhereInput = { deletedAt: null };
  if (accountId) where.accountId = accountId;
  if (categoryId) where.categoryId = categoryId;
  if (type) where.type = type;
  if (search) where.note = { contains: search, mode: 'insensitive' };
  if (startDate || endDate) {
    where.date = {};
    if (startDate) (where.date as Prisma.DateTimeFilter).gte = new Date(startDate);
    if (endDate) (where.date as Prisma.DateTimeFilter).lte = new Date(endDate);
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

transactionsRouter.post('/', async (req, res) => {
  const { labelIds, ...data } = createTransactionSchema.parse(req.body);
  const transaction = await prisma.transaction.create({
    data: {
      ...data,
      date: new Date(data.date),
      labels: labelIds.length ? { create: labelIds.map((labelId) => ({ labelId })) } : undefined,
    },
    include: { account: true, category: true, labels: { include: { label: true } } },
  });
  res.status(201).json(transaction);
});

transactionsRouter.put('/:id', async (req, res) => {
  const { labelIds, ...data } = updateTransactionSchema.parse(req.body);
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
  await prisma.transaction.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
  res.json({ success: true });
});
