import { Router } from 'express';
import { prisma } from '../db';

export const goalsRouter = Router();

goalsRouter.get('/', async (_req, res) => {
  const goals = await prisma.savingsGoal.findMany({
    include: { account: true },
    orderBy: { createdAt: 'desc' },
  });
  const result = goals.map(g => {
    const percent = g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0;
    const daysLeft = g.deadline ? Math.max(0, Math.ceil((new Date(g.deadline).getTime() - Date.now()) / 86400000)) : null;
    return { ...g, percent, daysLeft };
  });
  res.json(result);
});

goalsRouter.post('/', async (req, res) => {
  const { name, targetAmount, deadline, accountId, color } = req.body;
  const goal = await prisma.savingsGoal.create({
    data: { name, targetAmount, deadline: deadline ? new Date(deadline) : null, accountId: accountId || null, color: color || 0 },
    include: { account: true },
  });
  res.status(201).json(goal);
});

goalsRouter.put('/:id', async (req, res) => {
  const data: any = { ...req.body };
  if (data.deadline) data.deadline = new Date(data.deadline);
  const goal = await prisma.savingsGoal.update({
    where: { id: req.params.id }, data,
    include: { account: true },
  });
  res.json(goal);
});

// Add/subtract from saved amount
goalsRouter.post('/:id/contribute', async (req, res) => {
  const { amount } = req.body;
  const goal = await prisma.savingsGoal.findUniqueOrThrow({ where: { id: req.params.id } });
  const updated = await prisma.savingsGoal.update({
    where: { id: req.params.id },
    data: { savedAmount: goal.savedAmount + amount },
    include: { account: true },
  });
  res.json(updated);
});

goalsRouter.delete('/:id', async (req, res) => {
  await prisma.savingsGoal.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});
