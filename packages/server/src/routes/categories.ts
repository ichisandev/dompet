import { Router } from 'express';
import { prisma } from '../db';
import { createCategorySchema } from '@dompet/shared';

export const categoriesRouter = Router();

categoriesRouter.get('/', async (_req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  res.json(categories);
});

categoriesRouter.post('/', async (req, res) => {
  const data = createCategorySchema.parse(req.body);
  const category = await prisma.category.create({ data });
  res.status(201).json(category);
});

categoriesRouter.put('/:id', async (req, res) => {
  const data = createCategorySchema.partial().parse(req.body);
  const category = await prisma.category.update({ where: { id: req.params.id }, data });
  res.json(category);
});

categoriesRouter.delete('/:id', async (req, res) => {
  // Check if category has transactions
  const count = await prisma.transaction.count({ where: { categoryId: req.params.id } });
  if (count > 0) return res.status(400).json({ error: `Category has ${count} transactions. Merge it first.` });
  await prisma.budgetCategory.deleteMany({ where: { categoryId: req.params.id } });
  await prisma.recurringTransaction.deleteMany({ where: { categoryId: req.params.id } });
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Merge: reassign all transactions/budgets/recurring from source to target, then delete source
categoriesRouter.post('/:id/merge/:targetId', async (req, res) => {
  const { id, targetId } = req.params;
  if (id === targetId) return res.status(400).json({ error: 'Cannot merge category into itself' });
  await prisma.$transaction([
    prisma.transaction.updateMany({ where: { categoryId: id }, data: { categoryId: targetId } }),
    prisma.recurringTransaction.updateMany({ where: { categoryId: id }, data: { categoryId: targetId } }),
    prisma.budgetCategory.deleteMany({ where: { categoryId: id } }),
    prisma.category.delete({ where: { id } }),
  ]);
  res.json({ ok: true });
});
