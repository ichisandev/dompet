import { Router } from 'express';
import { prisma } from '../db';
import { reconcileSchema } from '@dompet/shared';

export const reconcileRouter = Router();

reconcileRouter.get('/', async (_req, res) => {
  const reconciliations = await prisma.reconciliation.findMany({
    include: { account: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(reconciliations);
});

reconcileRouter.post('/', async (req, res) => {
  const { accountId, actualBalance } = reconcileSchema.parse(req.body);

  const account = await prisma.account.findUniqueOrThrow({ where: { id: accountId } });
  const result = await prisma.transaction.aggregate({
    where: { accountId, deletedAt: null },
    _sum: { amount: true },
  });
  const expectedBalance = account.initialBalance + (result._sum.amount || 0);
  const adjustmentAmount = actualBalance - expectedBalance;

  // Find or create the Reconciliation Adjustment category
  let category = await prisma.category.findUnique({ where: { name: 'Reconciliation Adjustment' } });
  if (!category) {
    category = await prisma.category.create({ data: { name: 'Reconciliation Adjustment', isCustom: true } });
  }

  const [reconciliation] = await prisma.$transaction([
    prisma.reconciliation.create({
      data: { accountId, expectedBalance, actualBalance, adjustmentAmount },
      include: { account: true },
    }),
    ...(adjustmentAmount !== 0
      ? [
          prisma.transaction.create({
            data: {
              accountId,
              categoryId: category.id,
              amount: adjustmentAmount,
              type: adjustmentAmount > 0 ? 'Income' : 'Expenses',
              note: `Balance reconciliation adjustment`,
              date: new Date(),
              transfer: true,
            },
          }),
        ]
      : []),
  ]);

  res.status(201).json(reconciliation);
});
