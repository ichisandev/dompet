import { Router } from 'express';
import { prisma } from '../db';
import { createLabelSchema } from '@dompet/shared';

export const labelsRouter = Router();

labelsRouter.get('/', async (_req, res) => {
  const labels = await prisma.label.findMany({ orderBy: { name: 'asc' } });
  res.json(labels);
});

labelsRouter.post('/', async (req, res) => {
  const data = createLabelSchema.parse(req.body);
  const label = await prisma.label.create({ data });
  res.status(201).json(label);
});

labelsRouter.put('/:id', async (req, res) => {
  const data = createLabelSchema.partial().parse(req.body);
  const label = await prisma.label.update({ where: { id: req.params.id }, data });
  res.json(label);
});

labelsRouter.delete('/:id', async (req, res) => {
  await prisma.transactionLabel.deleteMany({ where: { labelId: req.params.id } });
  await prisma.label.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});
