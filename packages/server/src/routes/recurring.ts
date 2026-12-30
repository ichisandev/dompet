import { Router } from 'express';
import { prisma } from '../db';

export const recurringRouter = Router();

recurringRouter.get('/', async (_req, res) => {
  const items = await prisma.recurringTransaction.findMany({
    include: { account: true, category: true },
    orderBy: { nextDue: 'asc' },
  });
  res.json(items);
});

recurringRouter.post('/', async (req, res) => {
  const { accountId, categoryId, amount, type, paymentType, note, payee, frequency, dayOfMonth, dayOfWeek, daysOfWeek, nextDue } = req.body;
  const item = await prisma.recurringTransaction.create({
    data: {
      accountId, categoryId, amount, type,
      paymentType: paymentType || 'CASH', note: note || '', payee: payee || '',
      frequency: frequency || 'monthly', dayOfMonth: dayOfMonth || 1, dayOfWeek: dayOfWeek || 1,
      daysOfWeek: daysOfWeek || '',
      nextDue: new Date(nextDue),
    },
    include: { account: true, category: true },
  });
  res.status(201).json(item);
});

recurringRouter.put('/:id', async (req, res) => {
  const data: any = { ...req.body };
  if (data.nextDue) data.nextDue = new Date(data.nextDue);
  const item = await prisma.recurringTransaction.update({
    where: { id: req.params.id }, data,
    include: { account: true, category: true },
  });
  res.json(item);
});

recurringRouter.delete('/:id', async (req, res) => {
  await prisma.recurringTransaction.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

recurringRouter.patch('/:id/toggle', async (req, res) => {
  const item = await prisma.recurringTransaction.findUniqueOrThrow({ where: { id: req.params.id } });
  const updated = await prisma.recurringTransaction.update({
    where: { id: req.params.id }, data: { enabled: !item.enabled },
    include: { account: true, category: true },
  });
  res.json(updated);
});

recurringRouter.post('/process', async (_req, res) => {
  const now = new Date();
  const due = await prisma.recurringTransaction.findMany({
    where: { enabled: true, nextDue: { lte: now } },
  });
  const created = [];
  for (const r of due) {
    // For weekdays frequency, check if today is one of the selected days
    if (r.frequency === 'weekdays' && r.daysOfWeek) {
      const todayDay = r.nextDue.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
      const allowedDays = r.daysOfWeek.split(',').map(Number);
      if (!allowedDays.includes(todayDay)) {
        // Skip to next allowed day
        const next = new Date(r.nextDue);
        next.setDate(next.getDate() + 1);
        while (!allowedDays.includes(next.getDay())) next.setDate(next.getDate() + 1);
        await prisma.recurringTransaction.update({ where: { id: r.id }, data: { nextDue: next } });
        continue;
      }
    }

    const tx = await prisma.transaction.create({
      data: {
        accountId: r.accountId, categoryId: r.categoryId, amount: r.amount, type: r.type,
        paymentType: r.paymentType, note: r.note ? `${r.note} (recurring)` : '(recurring)',
        payee: r.payee, date: r.nextDue,
      },
    });
    created.push(tx);

    // Calculate next due date
    const next = new Date(r.nextDue);
    if (r.frequency === 'daily') {
      next.setDate(next.getDate() + 1);
    } else if (r.frequency === 'weekdays') {
      const allowedDays = r.daysOfWeek.split(',').map(Number);
      next.setDate(next.getDate() + 1);
      while (!allowedDays.includes(next.getDay())) next.setDate(next.getDate() + 1);
    } else if (r.frequency === 'weekly') {
      next.setDate(next.getDate() + 7);
    } else if (r.frequency === 'yearly') {
      next.setFullYear(next.getFullYear() + 1);
    } else {
      next.setMonth(next.getMonth() + 1);
    }
    await prisma.recurringTransaction.update({ where: { id: r.id }, data: { nextDue: next } });
  }
  res.json({ processed: created.length, transactions: created });
});
