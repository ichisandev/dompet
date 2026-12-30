import { Router } from 'express';
import { suggestCategories } from '../services/categorySuggest';
import { suggestAccount, suggestLabels, suggestNote } from '../services/transactionSuggest';

export const suggestRouter = Router();

suggestRouter.post('/category', async (req, res) => {
  const { payee, note, amount } = req.body;
  const suggestions = await suggestCategories({ payee, note, amount });
  res.json({ suggestions });
});

suggestRouter.post('/account', async (req, res) => {
  const { payee, note, categoryId } = req.body;
  const suggestions = await suggestAccount(payee, note, categoryId);
  res.json({ suggestions });
});

suggestRouter.post('/labels', async (req, res) => {
  const { payee, note, categoryId } = req.body;
  const suggestions = await suggestLabels(payee, note, categoryId);
  res.json({ suggestions });
});

suggestRouter.post('/note', async (req, res) => {
  const { payee } = req.body;
  const suggestions = await suggestNote(payee);
  res.json({ suggestions });
});

suggestRouter.post('/all', async (req, res) => {
  const { payee, note, amount } = req.body;
  const [category, account, labels, notes] = await Promise.all([
    suggestCategories({ payee, note, amount }),
    suggestAccount(payee, note),
    suggestLabels(payee, note),
    suggestNote(payee),
  ]);
  res.json({ category, account, labels, notes });
});
