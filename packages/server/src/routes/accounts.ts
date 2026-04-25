import { Router } from 'express';
import { prisma } from '../db';
import { createAccountSchema } from '@dompet/shared';

export const accountsRouter = Router();

accountsRouter.get('/', async (_req, res) => {
  const accounts = await prisma.account.findMany({ orderBy: { name: 'asc' } });
  res.json(accounts);
});

accountsRouter.post('/', async (req, res) => {
  const data = createAccountSchema.parse(req.body);
  const account = await prisma.account.create({ data });
  res.status(201).json(account);
});

accountsRouter.put('/:id', async (req, res) => {
  const data = createAccountSchema.partial().parse(req.body);
  const account = await prisma.account.update({ where: { id: req.params.id }, data });
  res.json(account);
});
