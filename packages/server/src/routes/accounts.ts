import { Router } from 'express';
import { prisma } from '../db';
import { createAccountSchema } from '@dompet/shared';

export const accountsRouter = Router();

accountsRouter.get('/', async (_req, res) => {
  const accounts = await prisma.account.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  res.json(accounts);
});

accountsRouter.post('/', async (req, res) => {
  try {
    const data = createAccountSchema.parse(req.body);
    const account = await prisma.account.create({ data });
    res.status(201).json(account);
  } catch (e: any) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'Account name already exists' });
    throw e;
  }
});

accountsRouter.put('/:id', async (req, res) => {
  const data = createAccountSchema.partial().parse(req.body);
  const account = await prisma.account.update({ where: { id: req.params.id }, data });
  res.json(account);
});

accountsRouter.delete('/:id', async (req, res) => {
  const account = await prisma.account.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
  res.json(account);
});

accountsRouter.put('/reorder', async (req, res) => {
  const { ids } = req.body; // array of account IDs in desired order
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'ids array required' });
  await Promise.all(ids.map((id: string, i: number) => prisma.account.update({ where: { id }, data: { sortOrder: i } })));
  res.json({ ok: true });
});
