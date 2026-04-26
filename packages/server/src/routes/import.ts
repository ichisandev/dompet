import { Router } from 'express';
import { prisma } from '../db';

export const importRouter = Router();

importRouter.post('/', async (req, res) => {
  const { rows, mapping } = req.body;
  // mapping: { date: colIdx, amount: colIdx, type: colIdx, note: colIdx, accountName: colIdx, categoryName: colIdx }
  if (!rows?.length || !mapping) return res.status(400).json({ error: 'rows and mapping required' });

  let created = 0;
  for (const row of rows) {
    try {
      const accountName = row[mapping.accountName]?.trim();
      const categoryName = row[mapping.categoryName]?.trim();
      if (!accountName || !categoryName) continue;

      // Find or create account
      let account = await prisma.account.findUnique({ where: { name: accountName } });
      if (!account) account = await prisma.account.create({ data: { name: accountName } });

      // Find or create category
      let category = await prisma.category.findUnique({ where: { name: categoryName } });
      if (!category) category = await prisma.category.create({ data: { name: categoryName, isCustom: true } });

      const amount = parseFloat(row[mapping.amount]) || 0;
      const type = mapping.type !== undefined ? (row[mapping.type] || 'Expenses') : (amount >= 0 ? 'Income' : 'Expenses');

      await prisma.transaction.create({
        data: {
          accountId: account.id, categoryId: category.id,
          amount, type: type.includes('Income') || type.includes('income') ? 'Income' : 'Expenses',
          note: mapping.note !== undefined ? (row[mapping.note] || '') : '',
          date: new Date(row[mapping.date] || new Date()),
          payee: mapping.payee !== undefined ? (row[mapping.payee] || '') : '',
        },
      });
      created++;
    } catch { /* skip bad rows */ }
  }

  res.json({ imported: created, total: rows.length });
});
