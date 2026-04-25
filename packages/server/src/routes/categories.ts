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
