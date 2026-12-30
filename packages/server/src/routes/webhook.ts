import { Router } from 'express';
import { z } from 'zod';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { dirname, isAbsolute, resolve } from 'path';
import { prisma } from '../db';
import { parseNotification } from '../services/notificationParser';
import { suggestCategories } from '../services/categorySuggest';

export const webhookRouter = Router();

const notificationPayloadSchema = z.object({
  package: z.string().optional(),
  app: z.string().optional(),
  pkg: z.string().optional(),
  title: z.string().default(''),
  text: z.string().default(''),
  timestamp: z.union([z.string(), z.number()]).optional(),
  accountName: z.string().optional(),
  dryRun: z.boolean().optional(),
});

function getLogFilePath(): string {
  const dbUrl = process.env.DATABASE_URL || '';
  if (dbUrl.startsWith('file:')) {
    const dbPath = dbUrl.slice(5);
    const dir = isAbsolute(dbPath)
      ? dirname(dbPath)
      : resolve(__dirname, '../../prisma', dirname(dbPath));
    return resolve(dir, 'notification-logs.jsonl');
  }
  return resolve(__dirname, '../../prisma/notification-logs.jsonl');
}

function appendLog(entry: Record<string, unknown>) {
  try {
    const logPath = getLogFilePath();
    mkdirSync(dirname(logPath), { recursive: true });
    appendFileSync(logPath, JSON.stringify(entry) + '\n', 'utf8');
  } catch (err) {
    console.error('Failed to write notification log:', err);
  }
}

async function resolveAccount(accountName: string, autoCreate: boolean) {
  const accounts = await prisma.account.findMany({
    where: { deletedAt: null },
    orderBy: { sortOrder: 'asc' },
  });
  const lower = accountName.toLowerCase();
  const exact = accounts.find((a) => a.name.toLowerCase() === lower);
  if (exact) return exact;

  const partial = accounts.find((a) => a.name.toLowerCase().includes(lower));
  if (partial) return partial;

  if (autoCreate) {
    return prisma.account.create({
      data: { name: accountName, currency: 'IDR', color: 2 },
    });
  }
  return null;
}

async function resolveCategory(type: 'Income' | 'Expenses', payee: string, note: string, amount: number) {
  const categories = await prisma.category.findMany();
  const findByName = (name: string) =>
    categories.find((c) => c.name.toLowerCase() === name.toLowerCase());

  if (type === 'Income') {
    return findByName('Income') || findByName('Other') || categories[0] || null;
  }

  // Try historical payee/note suggestion when we have a payee
  if (payee) {
    const suggestions = await suggestCategories({ payee, note, amount });
    if (suggestions.length > 0) {
      const top = categories.find((c) => c.id === suggestions[0].categoryId);
      if (top && top.name.toLowerCase() !== 'income') return top;
    }
  }

  return findByName('Unsure') || findByName('Other') || categories[0] || null;
}

webhookRouter.post('/notification', async (req, res) => {
  const body = notificationPayloadSchema.parse(req.body);
  const pkg = (body.package || body.app || body.pkg || '').trim();
  const receivedAt = new Date().toISOString();

  const parsed = parseNotification({
    package: pkg,
    title: body.title,
    text: body.text,
    timestamp: body.timestamp,
    accountName: body.accountName,
  });

  if (!parsed.ok) {
    if (!body.dryRun) {
      appendLog({
        receivedAt,
        package: pkg,
        title: body.title,
        text: body.text,
        status: 'ignored',
        reason: parsed.reason,
      });
    }
    return res.status(200).json({ status: 'ignored', reason: parsed.reason });
  }

  if (body.dryRun) {
    return res.status(200).json({ status: 'parsed', parsed: parsed.data });
  }

  const account = await resolveAccount(parsed.data.accountName, parsed.data.autoCreateAccount);
  if (!account) {
    appendLog({
      receivedAt,
      package: pkg,
      title: body.title,
      text: body.text,
      status: 'error',
      reason: `account_not_found:${parsed.data.accountName}`,
    });
    return res.status(400).json({
      status: 'error',
      error: `Account "${parsed.data.accountName}" not found in Dompet`,
    });
  }

  const category = await resolveCategory(
    parsed.data.type,
    parsed.data.payee,
    parsed.data.note,
    parsed.data.amount
  );
  if (!category) {
    return res.status(400).json({ status: 'error', error: 'No categories available in Dompet' });
  }

  const signedAmount =
    parsed.data.type === 'Expenses'
      ? -Math.abs(parsed.data.amount)
      : Math.abs(parsed.data.amount);
  const txDate = parsed.data.date;

  // Deduplicate identical notifications within ±2 minutes
  const existing = await prisma.transaction.findFirst({
    where: {
      accountId: account.id,
      amount: signedAmount,
      note: parsed.data.note,
      date: {
        gte: new Date(txDate.getTime() - 120_000),
        lte: new Date(txDate.getTime() + 120_000),
      },
      deletedAt: null,
    },
    include: { account: true, category: true },
  });

  if (existing) {
    appendLog({
      receivedAt,
      package: pkg,
      title: body.title,
      text: body.text,
      status: 'duplicate',
      transactionId: existing.id,
    });
    return res.status(200).json({ status: 'duplicate', transaction: existing });
  }

  const transaction = await prisma.transaction.create({
    data: {
      accountId: account.id,
      categoryId: category.id,
      amount: signedAmount,
      type: parsed.data.type,
      paymentType: 'CASH',
      note: parsed.data.note,
      payee: parsed.data.payee,
      date: txDate,
    },
    include: { account: true, category: true },
  });

  appendLog({
    receivedAt,
    package: pkg,
    title: body.title,
    text: body.text,
    status: 'created',
    transactionId: transaction.id,
    parsed: {
      account: account.name,
      category: category.name,
      type: transaction.type,
      amount: transaction.amount,
      payee: transaction.payee,
    },
  });

  return res.status(201).json({ status: 'created', transaction, parsed: parsed.data });
});

webhookRouter.get('/notifications', (req, res) => {
  const limit = Math.min(parseInt(String(req.query.limit || '50'), 10) || 50, 200);
  const logPath = getLogFilePath();
  if (!existsSync(logPath)) {
    return res.json({ data: [], total: 0 });
  }
  const lines = readFileSync(logPath, 'utf8')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  const entries = lines
    .slice(-limit)
    .reverse()
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return { raw: line };
      }
    });
  res.json({ data: entries, total: lines.length });
});
